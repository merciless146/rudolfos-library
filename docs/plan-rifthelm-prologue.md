# Rifthelm: the tutorial and prologue (plan)

A tutorial that is also the start of the story. A new pilot sits a flying test in a Dodo at a Core Security port near
the middle of the galaxy, taught by its air-traffic controller. The last job of the test is a salvage run to the school's own ship graveyard, and what waits there is not part of the test: Riftborn. The pilot escapes,
is given a license, names the power they come from, and the ordinary game begins. Part of
[plan-rifthelm.md](plan-rifthelm.md); it takes the place of the "rumour" in
[plan-rifthelm-core.md](plan-rifthelm-core.md) (its question 14).

**Status (2026-12-31): all seven parts are built** (track rt): all eleven chapters, the license, and the buttons that lead there; a controller and touch, for the whole game; and all of it in nine languages. Parts 1 to 6 are merged. Left: the questions below, the owner's. Notes from the building are under each part.

The plan was revised the same day it was written, at the owner's word (below): a second mission, the graveyard and its black box, which is now how the ambush comes; eleven chapters where there were nine. Building started once
it was merged. Numbers marked *start* are starting values, to be tuned in play.

## The owner's words (2026-12-28)

> "A tutorial for how to play the game, available from the starting menu, that gives a story prologue where the pilot is
> placed in a Dodo idle outside of a starport in CoreSec space, near the center of the normal galaxy. The pilot follows
> the instructions of an air-traffic controller, whom asks for the pilot's name. The ATC then guides the pilot on how to
> do various flight-based interactions in the game, navigate the port menus, buy/sell cargo, accept missions, use port
> contacts, use and fix their ship, aim and fire weapons, use the cruise function, use the telescope, use the starmap,
> jump to systems, etc. (all sorted in an order appropriate for the tutorial and storytelling). The prologue ends with the
> air-traffic controller realizing something is wrong, then quickly announcing in surprise and panic that Riftborne ships
> have entered the CoreSec testing zone. The controlled environment being compromised due to an ambush by Riftborne ships
> which the player must escape from. Once the player escapes and returns to port safely, the ATC apologizes and states
> that the Riftborne have never been seen this far out from the Maw, and remarks on how they have been growing bolder and
> bolder, but nonetheless congratulates the pilot and offers to send them back to their home power with their new pilot's
> license. The traffic controller asks for a reminder of where they are from, which shows the player the
> faction/starter-ship selection menu. Selecting from that point on plays the game like normal, with the pilot being
> transferred to the selected power's starting system immediately."

What was settled with it for this track:
- **Optional,** opened from the starting menu; it can be left and gone back to, and never touches an existing save. A
  pilot who skips it starts as today.
- **Every lesson works** with keyboard and mouse, controller and touch as the game does, and names the player's own keys.
- **The Dodo** is the hull `wren`.
- **Text through i18n keys,** English first; the other languages in a pull request after it.
- **The ambush cannot be lost for good:** destroyed, the pilot tries again.
- **The Core's story** still begins in the Rift (Act I, track rs), for everyone, prologue or not.

### The owner's words on the second mission (2026-12-28)

> "Refine the tutorial and show me the entire in-game playthrough from beginning to end. Add a second mission for scanning
> a graveyard and salvaging a black box, then work that into how the ambush occurs."

**How it was read:** the second mission is one of the game's own distress missions (`distress.js`: a black box at a ship
graveyard, found with the telescope as a distress signal), so that the prologue teaches the real thing. In the ordinary
game somebody waits at such a signal; here it is the Riftborn, lying cold among the hulks, and the black box is what tells
of them. The ambush is no longer ships dropping in on a firing range: the pilot flies into it, carrying the proof out.

## In short

- **A game of its own,** as duels are: opened by `?prologue`, with its own galaxy in memory. It writes one small record
  (`prologue`) and the settings, nothing else, until the license is given.
- **Eleven chapters.** Each is a checkpoint: leave at any time, go on from the start of the chapter you were in.
- **Lessons are done by doing them.** The controller says what to do and with which key; the next line comes when it is
  done. No "press to continue", and nothing in the first nine chapters can be failed.
- **The real game teaches the game:** the same flight, port screens, market, map and telescope, with real prices, in two
  real systems of the galaxy. Only who is there and when is written.
- **Three gaps in the game stood in the way** and were mended first, for the whole game (Part 2): with a controller alone, no
  card and no starport screen could be worked, and neither a controller nor touch could use the telescope.

## Where things stand

Read from the code of main on 2026-12-28 (`24274ca`).

- **There is no title screen.** A first start asks which of the two games, then shows "Choose your origin" (the twelve
  powers, each with its starter ship), then "New pilot" (name, difficulty, Hardcore). A later start goes straight to the
  pilot played last. The pilots' screen (six slots) opens from the pause menu. So "the starting menu" here is the origin
  screen and the pilots' screen.
- **A game of its own exists twice:** duels (`?duel`) and flying over a Flashpoint battle (`?orbit`). `play.js` `own`
  keeps them out of the pilots and the galaxy; `persist` saves nothing in them. Thirteen lines of `play.js` ask for
  `game.duel || game.air`, most of them to keep raids, assaults, graveyards, wakes and the like away; many more ask for one.
- **First-time hints exist** (`hintDue`, `cruisewords.js`): four of them, about cruise. They name the player's own key
  through `inKey`, by the device in hand (`inHand`: keys, controller, touch).
- **Core Security exists** in Flashpoint (Bulwark): the joint force that keeps the Core's ground, in slate, white and
  amber, with an emblem. It is no power, has no ports and no currency.
- **A port without a holder half works.** It trades in SU. Its bulletin board says "No great power posts here while the
  system is fought over", and its Contacts have no authority, war office or exchange.
- **The Riftborn** cross to this side only at the Maw (`RIFTBORN.maw`), as the controller will say.
- **Nobody holds the space the owner describes.** Of 84,265 stars 2.4 to 3.3 pc from the Maw, no power claims any.
  The nearest powers' capitals are 3.9 to 4.5 pc out.

## The place

- **The port: Voria,** a real star (`0,0,-1/4273#6`): orange, 4,620 K, 2.5 pc from the Maw, just outside the Core. Seven
  worlds and four moons; the outermost world, Voria h, is a ringed gas giant. No ruins, no life, nobody's.
- **The starport** is a Bloom over the desert world Voria f, put there by the prologue (as a capital's port is put over
  its home) and held by Core Security.
- **The testing zone** is open space off Voria h and its rings, marked by four beacons and a buoy: the finest view in the
  system, and far from help.
- **The school's graveyard** lies over Voria h too, 60 km on from the zone (*start*): three old hulks the school laid
  years ago for its salvage lesson, and a practice recorder adrift among them. It is a standing graveyard as
  `canisters.js` makes them, put there by the prologue; its hulks hold a few tonnes of ordinary scrap. **On the day of
  the test there are five hulls:** two Riftborn ships lie among them with everything shut down, drawn as the game draws
  a Riftborn wreck. And the recorder adrift is not the school's: it is the black box of the Core Security cutter
  *Harrow*, lost there four days before.
- **The next system: Ixarmos** (`0,0,-1/4273#14`), 0.12 pc off: a yellow star with two worlds, both to be found with
  the telescope, and a small Core Security depot over Ixarmos c.
- **Measured** with the Dodo's starter fit, nose on the target, full throttle: port to Voria h 45 s of cruise; to one of
  its moons 50 s. The jump costs next to no fuel of its three cells. The Dodo reaches 2 pc.
- **Misjumps:** about 6% there in the ordinary game. **In the prologue a jump always arrives.** The controller says that
  it is not always so.
- **In the ordinary game both systems stay as they are,** empty and unclaimed. A pilot who goes back finds no port: Core
  Security has moved its school (the license says so). *(Question 2.)*

**Core Security this far in:** Bulwark's beacon stands on worlds near the Maw, inside the Core, where the Riftborn are
known. Voria is outside it, behind that line. That is what shocks the controller, so nothing in Flashpoint is
contradicted.

## The controller

**Controller Odile Marr**, of Voria Control. Dry, exact, a little fond of her students; calls the pilot by name from the
moment she has it. She teaches in short sentences, one thing at a time. When the Riftborn come her sentences break. No
voice is recorded: she speaks in text, with a short radio click made in the game.

**Where she is shown:** a panel of its own (`prologue.js` makes it, over the flight view, the maps and the starport
alike), because the HUD's messages go by in 8 seconds and are not drawn over the port. It has:
- her line, then **the task** in its own row with the keys in it, then how far it has come (2 of 4 gates);
- **the last line stays** until the task is done. After 25 s (*start*) without progress she says it another way;
- small buttons **Again**, **Skip this lesson** and **Leave**;
- the thing meant is ringed: a gate in space, a button of the starport, a row of the market;
- the HUD's size and the high contrast setting, no movement with Reduce motion, and `aria-live` so that a screen reader
  says each line once;
- a place that never covers what the lesson is about: under the target card in flight, over the starport's function bar
  in port, the top of the screen on a phone.

**Keys are always the player's own.** Every line takes `{key}` through `inKey`, by the device last used, and is drawn
again when the device or the binding changes. An action with no key on that device is named by the way there is: the
radial menu or a touch button. A test goes through every lesson on every device and fails on "Unbound".

## The eleven chapters

"Done when" is what the game sees, never a key pressed: whoever already knows another way is right too.

| | Chapter | The lessons, in order | Done when |
|---|---|---|---|
| 1 | **Hold position** | Idle 2.5 km off the starport; the controller calls and asks the name | the name is given (or left empty: "pilot") |
| 2 | **Handling** | look round (pitch, yaw, roll); throttle up and stop; strafe; flight assist off and on; through four gates | each axis used; stopped; the assist off, then on; four gates |
| 3 | **Coming in** | target the port; ask for docking; follow the lane in, by hand or by the Autopilot Computer | docked |
| 4 | **The starport** | what the bar's screens are; refuel (the Dodo starts with 1 cell of 3); the bulletin board: take the test run; the market: buy 2 t for the depot; Contacts: the licensing desk | refuelled; the mission taken; 2 t aboard; the desk signed |
| 5 | **Between stars** | launch; clear of the port's 10 km; the star map: find Ixarmos, plot the route; align and jump | arrived |
| 6 | **Ixarmos** | arrived in cruise at its lowest speed: the telescope, two worlds; cruise to the depot; dock; sell the 2 t; hand in the mission; jump back | both worlds observed; sold; paid; back at Voria |
| 7 | **A second job** | cruise to the port; dock again, by hand if the pilot dares; the bulletin board: take "Recover the black box"; what "Danger" on a job means | docked; the mission taken; launched |
| 8 | **The testing zone** | cruise to the zone; combat mode; aim at a still drone, then a moving one, then two; the Internal systems; a drill: a module fails, a reboot brings it back | four drones; the module working again |
| 9 | **The graveyard** | the telescope again: a distress signal, static that clears into Morse; identify it; cruise to it; analysis mode and the pulse scanner: count what is there; target a wreck; the hatch; scoop the black box | the signal identified; arrived; pulsed; the black box aboard |
| 10 | **The ambush** | the recorder's last entry; two of the hulls light up; get clear, charge cruise, run for the port; dock damaged | docked, the black box still aboard |
| 11 | **The license** | the black box handed over; repair at the port; the controller's words; the license; "where are you from?" | a power chosen: the ordinary game |

- **Why this order:** near and safe before far. The trade gives the jump a reason; the telescope comes where the game
  itself first allows it, in slow cruise after a jump, and comes back for the signal so that it is used twice; the
  weapons come before the graveyard because the controller says, truly, that somebody is usually waiting at a signal;
  and the salvage comes last, at the place where the weapons will not be enough.
- **Two jobs, two kinds:** the first is a delivery that pays for trade; the second is the game's own distress mission
  (`distress.js`, `type: 'blackbox'`), with its card, its danger line and its cargo that cannot be sold. The pilot leaves
  the prologue knowing how the bulletin board works and what its dearest jobs are like.
- **Real prices:** nine goods in stock at Voria sell for more at Ixarmos, by 3 to 20%. The controller points at
  Machinery (51 SU a tonne at Voria, 60 at Ixarmos on day 200). Any good may be bought. A loss is a lesson too, and she
  says so.
- **Money:** 1,000 SU of the school's (*start*). It stays with the school.
- **Told, not practised,** in a sentence each where they belong: missiles and flares (the Dodo has none fitted),
  the shipyard, outfitting, insurance, landing, mining, colonies. Each names where to find it later.
- **The hold is 3 t** with the starter fit, so 2 t always fit, and it is empty again (sold at Ixarmos) when the black
  box, 1 t, comes aboard. A pilot who kept the cargo still has room for it.
- **Hydrogen scoops, wakes and cruisebreakers** are left to the first-time hints, which are off during the prologue and
  not marked as seen by it.

### Her lines

The English as it will stand in the game (`prologuewords.js`), but for polish in play. `{name}`, `{key…}` and `{n}` are
filled in. *Task* is the panel's second row.

**1. Hold position**
- "Dodo at two and a half kilometres, this is Voria Control. You're holding very nicely. That is because the engine is
  off."
- "I'm Controller Marr. I'll be taking you through your flying test today. Core Security runs the test, I run Core
  Security's patience. Who am I speaking to?" *Task: your name.*
- "{name}. Good, that's going on the form." / with none: "No name. I'll put down 'pilot'. We can both live up to it."

**2. Handling**
- "First, the view. Nose up and down: {keyPitchUp}, {keyPitchDown}. Turn: {keyYawLeft}, {keyYawRight}. Roll:
  {keyRollLeft}, {keyRollRight}. There's no up out here, so pick one you like." *Task: turn the ship each way.*
- "Now throttle. {keyFaster} for more, {keySlower} for less, {keyStop} for none. Show me some, then show me none."
  *Task: speed up, then stop.*
- "The small jets push you sideways without turning: {keyStrafeL}, {keyStrafeR}, {keyStrafeU}, {keyStrafeD}. You'll want
  them near anything you can't afford." *Task: slide sideways.*
- "Flight assist is what makes you stop when you ask. {keyFa} turns it off. Try it, and notice how much you miss it."
  *Task: flight assist off, then on again.*
- "Four gates ahead. Through all of them, any speed. Nobody has failed this part. One person did apologise to a gate."
  *Task: {n} of 4 gates.*

**3. Coming in**
- "That's flying. Now the hard part, which is stopping indoors. {keyNavTarget} until your target is the port, then
  {keyDock} and ask me for a pad." *Task: ask for docking.*
- "Voria Control, clearance granted. I do enjoy saying that. You have five minutes; keep right in the lane."
- "Your Dodo has an Autopilot Computer. Leave the stick alone and it will bring you in. Touch the throttle and it's all
  yours." *Task: dock.*

**4. The starport**
- "Welcome aboard. Everything a port does is on the bar at the bottom. You're low on fuel, and that's deliberate: top
  left, Refuel." *Task: refuel.*
- "Bulletin board. That's where the work is. There's one job on it with your name on, because I put it there. Take it."
  *Task: accept the test run.*
- "The job wants you at our depot at Ixarmos, and an empty hold earns nothing. Market: a good that's cheap here and dear
  there. Machinery is a safe bet. Two tonnes." *Task: buy 2 t of anything.*
- "Last, Contacts: the people behind the port. Insurance lives there, and the authorities, and now and then someone more
  interesting. See the licensing desk and sign for the ship." *Task: sign at the licensing desk.*
- "Shipyard, Outfitting, Cartographics, Status: have a look, they don't bite. When you're ready, Launch." *Task: launch.*

**5. Between stars**
- "A port holds your drive down for ten kilometres. Fly out past that and open the star map: {keyMap}." *Task: open the
  star map.*
- "Four million stars, and yes, that is all of them. Ixarmos is the ringed one. Pick it and plot the route: {keyRoute}."
  *Task: plot a route to Ixarmos.*
- "Close the map. {keyJump} to jump: the ship lines itself up with the star, charges, and goes. Closer to the Maw a drive
  can catch on the wrong star. Not today, I've checked." *Task: jump to Ixarmos.*

**6. Ixarmos**
- "Still with me? Relays. I can hear you anywhere, I'm afraid. You've come out in cruise, at its slowest. That's the one
  speed the telescope works at: {keyScope}." *Task: open the telescope.*
- "Two worlds here. Listen: the ping rises as you get warmer. Close in until the inner circle sits on the world, then
  observe it." *Task: {n} of 2 worlds observed.*
- "You could sell that to a cartographer. Now stow it, target the depot, and throttle up. Cruise slows by itself as you
  arrive; {keyCruise} starts and stops it." *Task: cruise to the depot and dock.*
- "Sell what you brought, then hand in the job on the bulletin board." *Task: sell your cargo; hand in the job.*
- a gain: "{n} SU up. That's a living, that is." / a loss: "{n} SU down. Now you know what the price column is for."
- "Home, please. Same way you came." *Task: jump back to Voria.*

**7. A second job**
- "Welcome home. Bring her in yourself this time: {keyDock} for a pad, then fly the lane. Or touch nothing and let the
  computer do it. I shan't tell." *Task: dock.*
- "One more job on the board, and it's the kind that pays out here: salvage. The school keeps three old hulks over Voria
  h, with a recorder adrift among them calling for help. Take it." *Task: accept "Recover the black box".*
- "See where it says 'Danger'? On a real one, somebody is usually waiting at the signal. Ours is a drill and nobody is.
  All the same: guns first. Launch." *Task: launch.*

**8. The testing zone**
- "Fly out to Voria h, the big one with the rings. Look for the amber beacons." *Task: cruise to the testing zone.*
- "You're inside. Four drones, no feelings. {keyMode} for combat mode, {keyTarget} for what's in your sights, {keyFire}
  to fire. Inside two and a half kilometres, or you're only lighting it up." *Task: {n} of 4 drones.*
- after the first: "This next one moves. Put your shots on the marker ahead of it, not on it."
- "Now I break something of yours. Nothing personal." (the manoeuvring jets fail) "{keySystems} shows what's hurt. A
  reboot shuts the ship down, mends what broke with what didn't, and starts again. You'll breathe the reserve for a bit.
  It's plenty." *Task: reboot.*
- "And there it is. Flying, trading, shooting. One job left on your board, {name}, and then I sign the form."

**9. The graveyard**
- "A recorder calls on one channel until somebody comes. Start cruise, throttle to nothing, telescope: {keyScope}. You'll
  hear static. Where it clears into beeps, that's her." *Task: identify the distress signal.*
- "That's the one, and it's on your list now. Cruise to it. The drive drops you out a little short of a signal, in case
  of company." *Task: cruise to the signal.*
- "Before you touch anything out here, look. {keyMode} for analysis mode, {keyPulse} for the pulse." *Task: a pulse
  scan.*
- the pulse reads five wrecks: "Five hulls. I laid three." … "Scavengers drag wrecks about, it happens. I'm sending the
  patrol out to tidy up. Fetch my box and come home, please."
- "Hatch open: {keyHatch}. Under twenty metres a second, and drift onto the lamp." *Task: scoop the black box.*
- aboard: "That's on the form. That's… wait. That isn't my recorder. That's off the cutter *Harrow*. She stopped
  answering four days ago."

**10. The ambush**
- the recorder, in a row of its own (`HARROW · LAST ENTRY`): "—two hulls, cold, in among the school's wrecks. No lamps,
  no heat. They are not wre—"
- "{name}. Shut the hatch. Slowly. Don't—"
- "They're lighting up. That's not possible. They don't come out here. They *don't*—"
- "Listen to me. Those are Riftborn. This is not the test. Do not fight them, you cannot fight them. Turn for home and
  *go*!" *Task: get 5 km clear.*
- "Patrol, weapons free, the big one is yours! Pilot, five kilometres, then {keyCruise}!" *Task: start cruise.*
- "It's charging. Keep going straight. Keep going." … "You're away. Don't slow down. I'm lighting every lamp I have."
  *Task: run for the port.*
- "I see you. Any pad, {name}. Every pad." *Task: dock.*
- destroyed: "No. No, no— Pilot, answer me." Then the card **"Try again"**, from the recorder's entry.

**11. The license**
- "You're down. You're down, and you're in one piece, which is more than I can say for my graveyard. Have that hull seen
  to. It's on us." *Task: repair.* (The black box is handed over on docking, as any distress mission's is.)
- "I'm sorry, {name}. That should have been the safest sky in the galaxy. The Riftborn have never been seen this far out
  from the Maw. Never. I filed the reports, season after season. Nobody reads a controller's reports."
- "They will read a cutter's last words. And you brought those home."
- "I've watched a great many people take this test, and none of them had to do *that*. You pass. This is your pilot's
  license. Core Security's seal, and my signature, which is worth more."
- "There's a transport leaving now, and I want you on it and well away from here. I'll have you sent home. Remind me,
  where is it you're from?" → **the origin menu.**
- on choosing: "{power}. Of course. Fly safe, {name}. And if you ever see one of those again, you run. Exactly like that."

### The graveyard and the ambush

- **The second job is a real distress mission** (`{kind: 'distress', type: 'blackbox'}`), written by the prologue rather
  than drawn: its site Voria, its graveyard the school's, one black box, to be brought back to Voria's port, paying 400 SU
  of the school's (*start*). Its card, its target display and its scoop are the game's. The telescope finds it exactly as
  in the ordinary game (track rg): static until the reticle nears it, Morse when it is close, a click to identify.
- **The pulse counts wrecks,** which it does not today: a phrase more in `play.js` `pulse`, for the whole game ("5 wrecks").
  That count is the lesson and the warning at once.
- **Nobody comes out before the box is aboard.** The game's own "waiting at the signal" (`dsCrew`) is off for this
  mission; the two Riftborn are hulls in `game.wrecks` until the recorder has spoken, then ships at the same places, turning.
- **What the Dodo is up against** (measured): 90 hull and 40 shield, 220 m/s. A Riftborn Bunyip does about 16 damage a
  second with everything hitting, a Smilodon 126. So the Dodo lasts 8 s against the one and 1 s against the other, and both
  are half again as fast. Left to the ordinary rules, nobody escapes. It has to be written.
- **How it is written** (*start*):
  - The recorder's entry takes 6 s, the lighting up 5 s more: lamps, then engines, then the turn. Nothing fires in that
    time. A pilot who is already running has 11 s of start.
  - **The Smilodon,** 6 km off across the field, is met by the school's two patrol ships, sent when the count came out
    wrong. They hold it for as long as the scene lasts. It never shoots at the pilot.
  - **The Bunyip comes for the pilot,** from 2.5 km. The *Harrow* hurt it before she died (the recorder's entry is why
    it is slow): 150 m/s. Its shots land one in three.
  - **Away from it** the Dodo gains 70 m/s: out of its guns' reach in the first seconds, and in about 35 s past the 5 km
    within which a hostile ship holds a drive. Cruise then charges in the usual 3 s.
  - **Fighting it** is allowed. It cannot be won: a Bunyip has 966 hull and 900 shield as a Riftborn, against one small
    laser. The controller shouts, and that is all.
  - It does not follow into cruise.
- **Always some damage:** the canopy or the jets are hit once, never the engines, so that chapter 11's repair is real.
- **The black box** is the mission's own cargo: it cannot be dropped, sold or lost but with the ship, and a try again
  begins with it aboard.
- **Trying again:** from the recorder's entry, whole, as often as wanted. The second try takes 0.7 of the damage, the
  third and later 0.4. From the third the panel also offers **"Skip this lesson"** in words: "Let Control bring you in".
- **Difficulty** is not asked before the license, so the ambush is the same for everybody.
- **Violence and flashes:** as in the ordinary game; Reduce flashing holds here too.

## The license, and the ordinary game

1. **The card.** "Pilot's license": the name, now changeable; the difficulty and Hardcore, exactly as today's New pilot
   screen has them (it is the same screen, without the power's line). They come here, before the last question, because
   the choice of a power must start the game at once.
2. **"Where are you from?"** The origin screen the game has, with her line in place of its introduction. All twelve powers,
   each with its starter ship.
3. **A power chosen: an ordinary new pilot,** the same as one who skipped: 20,000 SU in the power's currency, its starter
   ship, docked at its capital on the galaxy's own day. Nothing earned in the prologue comes along.
4. **What stays:** one line on the pilot's Status screen, "Pilot's license: Core Security, day {n} · recovered the *Harrow*'s recorder", from `P.license` (`{day, harrow: true}`; a pilot who was brought in by Control has the license without the second half). The
   story (track rs) can read it, so that the Steward or a Marshal may speak of Voria and of the *Harrow*. The prologue starts nothing in
   `story.js`.

**How the change is made safe.** The choice is written to the `prologue` record as **pending** (`{name, diff, hardcore,
power}`). The page then opens as the ordinary game. `start()` finds the pending license, makes the pilot in the first free
slot, saves it, and only then clears the record. Closed or crashed in between, the next start finishes it. No other pilot
is read or written.

**All six slots full:** the license is kept. The pilots' screen says "A license waits for a free slot", and the next
New pilot uses it. No pilot is ever deleted by the prologue.

## Where it is opened

- **The origin screen** (the first thing a new player sees after choosing the game): one button above the powers,
  **"Learn to fly first: the prologue"**, with a line of what it is. It has the keyboard's focus only when this galaxy has
  never had a pilot and the prologue was never opened. The powers stay on the same screen, one click away as today.
- **The pilots' screen:** the same button beside the slots; while one is unfinished, **"Go on with the prologue: chapter
  {n}"** and **"Start it again"**.
- **The pause menu** (in the ordinary game, not in a wing): "Prologue", beside Duels. The pilot is saved first, as for a
  duel.
- **In the prologue** the pause menu has: Resume, Settings, **Chapters**, Leave the prologue. Not there: Wing, Duels, Your
  pilot, saving to a file.
- **Chapters:** those reached can be played again from their start. Finished once, all of them, the ambush too.
- **Leaving** goes back to where it was opened from, and says that it can be gone on with.

## What is saved

**The record `prologue`,** beside `app`, `galaxy` and `pilot-1` to `pilot-6`; under 1 KB:

```
{v: 1, ch: 4, top: 4, name: "Ada", tries: 0, led: false, ended: false, pend: null}
```

- `ch`: the chapter to go on with; `top`: the furthest reached; `tries`: at the ambush; `led`: Control brought the pilot in; `ended`: finished once; `pend`:
  the license waiting to be used.
- **A chapter always starts from its own fixed state** (place, fuel, cargo, money, missions), made by `prologue.js`. So
  nothing of the flight has to be saved, and no save can be stuck.
- **The settings** are the account's. Keys bound during a lesson are kept, so the prologue saves the settings itself.
- **Checked on reading,** as every save: anything unsound is a fresh prologue.
- **"Save to a file"** carries it; **"Wipe the galaxy"** leaves it, since it holds no part of the galaxy but a waiting
  license, which works in the new one.
- **Flashpoint** is not touched.

## How it is built

- **`prologue.js`** (new; pure, tested in node): the chapters and lessons as data, each `{id, say, task, need, on(event)}`
  as `story.js` has its missions; the fixed state of each chapter; the record; the ambush's numbers. The game tells it what
  happened (`turned`, `stopped`, `gate`, `docked`, `refuelled`, `bought`, `accepted`, `observed`, `jumped`, `hit`,
  `rebooted`, `identified`, `pulsed`, `scooped`, `delivered`), and it answers with what to say and what to ring.
- **`prologueview.js`** (new): the panel, the rings, the license card, the chapters' list.
- **`prologuewords.js`** (new): every line by key. English first.
- **`play.js`** changes little: `?prologue` joins `own`; `game.pro` beside `game.duel` and `game.air`; the events above,
  one call each; the two systems' ports; who is there.
- **One question for all of them:** `apart()` (a duel, a battle's sky, the prologue) in place of `game.duel || game.air`
  where the prologue must also be left alone: raids, assaults, graveyards, distress calls, the day's turn, wakes, random
  ships. Cruise, jumps, the map and the port ask only for duels and battles, as today.
- **`port.js`:** a port's holder may be Core Security (a name and an emblem, no power): its bulletin board has the test
  run, its Contacts the licensing desk, and it is not "fought over". Only the prologue has such ports.
- **The market** needs nothing new: a port without a power trades in SU already.
- **The second job** needs little: `distress.js` takes a mission written for it (no draw, no crew of its own), and
  `canisters.js` a standing graveyard at a star that is no Wasteland; `pulse` counts wrecks. All three are small and are
  tested where those files are.

## Parts

Each part is one pull request, playable or useful by itself, and `Prologue.open` stays false (`?prologue` alone opens it,
no button anywhere) until Part 6. Each adds its tests and its note.

### Part 1. The frame
1. `prologue.js`, `prologueview.js`, `prologuewords.js`; the record; `?prologue`, its own galaxy, `apart()`.
2. Voria and its port; the panel; keys by device.
3. Chapters 1 to 3: the name, handling, docking.
4. Tests: the record; every lesson's end; a save before and after a prologue is the same to the byte.

**Built (2026-12-28), and what was chosen where this plan was silent:**
- **Her panel** stands at the right, over the target's card and clear of the messages and the crosshair (under it there is no room at 720 lines). On a phone it is under the target's card, or, on its side, in the top left corner over it; its buttons are in the pause menu there. From Part 4 on, the next jump's card and the Internal systems come up at the right too: they need a place beside it.
- **From one chapter to the next the flight goes on;** the fixed state is for coming back. Lost in chapters 1 to 3, the pilot starts the chapter again.
- **Before their lesson** docking (chapter 3), the map, cruise and jumps (chapter 5) wait, and she says so (`HOLDS`).
- **Simple controls,** which a new player has, keep flight assist on: its lesson comes only with Full controls.
- **The names:** Voria and Ixarmos are unclaimed, so the game would show them by their sector ("Pongo Sector 0093-0190-9864"). In the prologue they keep their own (`sectors.js` `hold`).
- **Nobody else flies there** yet, the port's own traffic included.
- **Words** for sticks and sliders are lines of their own (`.pad`, `.touch`).
- **The end for now** is a card after docking. An old save not yet moved to the six pilots is not written to; the settings are then not kept.
- **By controller alone** the flight works from the name to the pad; the cards (pause, the end) wait for Part 2.

### Part 2. A controller and touch, for the whole game
1. **Cards and the starport with a controller:** the D-pad moves between buttons, A presses, B goes back, the shoulder
   buttons change the starport's screen. A new small file; the cards of the first start and the pause menu too.
2. **The telescope with a controller:** opened from the radial menu; the left stick moves the reticle, the right stick
   magnifies, A observes.
3. **The telescope by touch:** opened from MENU; one finger moves it, two magnify, a tap observes.
4. Tests on all three, in the ordinary game. *(Track rg noted the telescope's gap on 2026-12-28.)*

**Built (2026-12-29), and what was chosen where this plan was silent:**
- **The menus** are in `padnav.js`, which looks at the page's own buttons and fields, so a new card or screen works without a line of its own. A card's way back is the button marked `data-back`; the pause menu's, `data-close`, is Start's too. `held(i)`: a button still down from a menu press, which flight leaves alone.
- **Sliders, dropdowns and numbers** are taken with A and let go with A or B. With the D-pad changing them at once, whatever stands beside one could not be reached.
- **The radial menu had no button on a controller,** and all sixteen are taken. It is the camera's (the right stick pressed), held; a short press is the camera still. Settings can give it one of its own.
- **The telescope** is in the radial menu in cruise only, for keys and touch as well. By touch the reticle moves as much as the finger does, so that the finger is not over it.
- **A line at the bottom** says what the buttons do. Lessons for a controller can lean on it.
- **Left as it is:** typing (a name can be empty; a wing's code needs a keyboard), "Load from a file" (a browser may want a real click), and Flashpoint's own menus.
- **For Part 4:** on the star map a controller turns, zooms, plots and changes tabs, but cannot pick a star. Chapter 5 asks for just that: it needs a way (a cross in the middle of the map, for instance). Touch has it.

### Part 3. The starport and trade (merged, #444)
1. Core Security as a port's holder; the test run on the board; the licensing desk.
2. Chapter 4, the rings on the port's buttons.

**Built (2026-12-29), and what was chosen where this plan was silent:**
- **At the port what stands is asked,** not what was pressed (`prologue.js` `dock`): full tanks, the job taken, 2 t aboard, the desk signed. Done in another order it counts all the same. The last lesson of the chapter is Launch.
- **Her panel** lies between the port's screen and its bar, and the screen makes room for it, so it covers nothing. What is meant glows: first the way to the screen, then the button on it, scrolled into sight.
- **What the school's port does:** fuel, repairs, restocking, buying, selling, its board and its desk. Everything else can be looked at; pressed, she says that the ship and the money are the school's. Nobody launches before the rest is done.
- **The money is 1,000 SU in SU,** and such a purse pays and is paid as it stands (`trade.js`). The free traders' 8% each way, which every other pilot pays where a port trades in SU, would have turned the good trade at Ixarmos into a loss.
- **The test run** pays 150 SU (*start*) and is a mission of its own kind, `prologue` (`TUNE.run`); it is done at the depot's board. **For Part 4:** the depot at Ixarmos needs `PLACE` and `proPort`; handing in belongs in `prologueview.js` `board`; the job never runs out in the prologue, since nothing there settles missions.
- **Core Security's mark** on the board is the game's own: a slate shield, a white bar, an amber light.
- **A lesson skipped at the port** is done for the pilot, with the school's money.
- **The end for now** is the card after launching.

### Part 4. Between stars (merged, #451)
1. Chapters 5 and 6: the map, the jump, the telescope, the depot, the sale.

**Built (2026-12-29), and what was chosen where this plan was silent:**
- **The star map by controller, for the whole game:** the D-pad goes from star to star on the screen (the nearest that way), and the view goes along at its edge; A plots the route, as before. The keys for the small jets do the same on a keyboard. A cross in the middle was not taken: the map turns about one star, so most others can never be brought there. With a dimensional phaser left and right are still the list of black holes, until up or down is used.
- **What stands is asked** (`prologue.js` `dock`), as at the port: the map may be opened before the port lets go, and a star picked and jumped to without a route has done both lessons. The ship's own survey of a system is not taken for the telescope's work.
- **The map opens close in** in these chapters, Voria and Ixarmos side by side: they are 0.12 pc apart, one dot at the map's ordinary scale.
- **A jump anywhere else waits** (`bound`), and she says so; so does a jump from Ixarmos before the job is handed in. In the prologue a jump always arrives.
- **The depot** is a Trefoil over Ixarmos c, Core Security's (`PLACE.depot`). Machinery sells there at 63 SU against 51 at Voria. It does not buy everything Voria sells: a pilot who brings only what it does not want goes on with a word about it.
- **Handing in** is a button on the depot's board; it pays 150 SU. Nobody launches between docking and that.
- **Her panel:** over the map under its buttons at the right (at the top on an upright phone); over the telescope at the lower left (under the messages on an upright phone). The mouse passes through it there, but for its buttons. In flight the next jump's card moves down to make room for it.
- **An arrow and a ring, "Open space",** show the way out of a port's hold; the depot has a ring too.
- **From a fixed start** chapters 5 and 6 have the goods, the job and the signature as if the starport had been done.
- **The end for now** is the card on arriving at Voria again.
- **For Part 5:** `STAY` in `prologue.js` has the lessons nobody launches from; `bound()` answers for chapters 5 and 6 only; `arrive()` puts the ship near Voria's star, in cruise. **For Part 6:** the map's own words are English on every language's screen, as they were.

### Part 5. The testing zone, the graveyard and the ambush
1. Chapter 7: home again, the second job on the board.
2. The beacons and drones; chapter 8 with the drill.
3. The school's graveyard; the written distress mission; the pulse's count; chapter 9.
4. Chapter 10: the recorder, the two hulls that are ships, the school's patrol; trying again.
5. **Checked by simulation as well as by hand:** a pilot who turns for home within 10 s of the hulls lighting up gets
   away in at least 19 of 20 seeded runs at the first try; one who does nothing does not; the black box is aboard at the
   port in every run that gets there.

**Items 1 and 2 built (2026-12-30; merged, #457), and what was chosen where this plan was silent:**
- **The day is 204,** not 200. On day 200 the star Voria itself stands between the port and Voria h, and threw the ship out of cruise with every module damaged. On day 204 the way is clear for days, and the port's mouth looks along it. Machinery still gains at Ixarmos. **The way home in chapter 10 is the same line.**
- **The zone** is 3.2 radii from Voria h, on its lit side and 18° over the rings: four amber beacons 2.6 km from a buoy. It is a navigation target of its own (`kind: 'zone'`), and cruise ends 5 km short of the buoy.
- **The drones** are among the ships (`n.drone`), so they are targeted, shot and seen on the scanner as ships are, but they are nobody's: hitting one is no crime. They fly round the buoy, never at the pilot, and take about 3 seconds of the Dodo's laser each. One not yet down is out again after docking or flying off.
- **Three lessons for four drones:** the one that waits, the one that moves, the two. Each can be skipped by itself.
- **"Put your shots on the marker ahead of it"** was not true of the Dodo: its laser hits at once and turns after the target by itself. She says to keep it inside the circle instead.
- **Combat mode** is how the ship comes, so its key is named only to a pilot who pulls the trigger in analysis mode. Analysis mode has its lesson in chapter 9.
- **The drill** breaks the RCS thrusters. Open the internal systems, then reboot; a repair at the port counts as well. A reboot leaves a tenth, and she puts the rest right herself, so the ship is whole for chapter 10.
- **The internal systems and her panel** stand side by side; with the HUD very large or the window narrow she goes to the left corner. On an upright phone she covers part of the list, not the broken line.
- **The second job** is a true distress mission (`prologue.js` `boxRun`), on the board under the paid run and then on the Status screen. Nothing looks for its signal yet: `play.js` keeps distress calls out of the prologue (`dsKey`, `apart()`).
- **The end for now** is the card after the reboot.
- **For items 3 to 5:** `scene.js` slows cruise for `kind: 'zone'`, not for `'distress'`: see whether the graveyard's target needs it. `bound()` answers null from chapter 7 on. The black box's graveyard is `yard: 'gy:school'`.

**Items 3 to 5 built (2026-12-30; merged, #466), and what was chosen where this plan was silent:**
- **The hulks are empty.** A Dodo's hold is 3 t: a few tonnes of scrap would have filled it before the box. If it is full all the same, she has a tonne put out.
- **The signal calls from chapter 9 on.** When the telescope opens, it is already pointed about 20° off it.
- **For the whole game:** cruise slows for a distress signal in the open; the pulse counts wrecks; with a controller the menu's Flare is the pulse in analysis mode, as the key is; the key for no throttle, and touch's throttle pulled all the way down, take the ship from the Autopilot. Before that, cruise assist put the throttle straight up again, and the telescope would not open.
- **Until the two are awake** her task is "Listen." and no way home is shown. Cruise does not catch, and nothing says why.
- **Its hours:** 8.5 s of recorder, 2.5 s of lamps, 3 s of turning; nothing fires in those 14 s. They run with her lines.
- **The Bunyip** flies at 150 m/s and does half of what its gun would (planned: a third; with that, a pilot who did nothing lived through it). One shot always goes home: the small jets down to about a third, the hull to 85%. What gets the pilot home is never shot below half. A second try has 0.7 of the damage, a third and later 0.4.
- **By simulation:** 40 of 40 pilots who turn for home within 10 s of the lamps get away at the first try; one who does nothing is lost about 24 s after the lamps.
- **The Smilodon and the two patrol ships** (Dire-Wolves) hold each other for as long as the scene lasts. None of their shots counts against the pilot. Both Riftborn are small ships, so "the big one is yours" became "the far one".
- **Skipping a lesson of the ambush** is being brought in by Control, from the first try on; after the second loss the button says so. The record has `led: true` then.
- **`tries`** goes back to 0 once the ambush is got through.
- **On a touch screen** her panel steps aside while MENU is open: it lay over some of it.
- **The end for now** is the card on docking, the box still aboard.
- **For Part 6:** `dsDeliver` is not called in the prologue: hand the box over in chapter 11. `rec.led` says that `P.license` goes without `harrow`. A pilot brought in has no damage to repair, so that lesson must be done already then. `proLostCard` in `play.js` shows how a card is made.

### Part 6. The license, and the doors opened (merged, #470)
1. Chapter 11, the black box handed over, the license card, the origin menu, the pending license, `P.license` on the Status screen.
2. The buttons on the origin screen, the pilots' screen and the pause menu; the chapters' list; `Prologue.open`.
3. The whole of it played through by a browser test, on keyboard, controller and touch, and its length measured.

**Built (2026-12-30), and what was chosen where this plan was silent:**
- **Its length: 23 to 24 minutes** on each device, for somebody who hears out every line and does each thing at once and right (`rifthelm_prologue_whole_browser_t.js`, which prints it by chapter; the longest are Ixarmos, 5 minutes, and the ambush, 3.5). A first-time player needs longer. The buttons say half an hour to an hour: an estimate, not measured with people.
- **Chapter 11 has three lessons:** the repair, what she has to say, the desk. Her words go on by themselves, and the license lies at the desk from the first of them on, for whoever does not want to wait. It is not given out before the hull is repaired. Nobody launches from there.
- **She says that they have been growing bolder,** as the owner's words have it, and congratulates the pilot.
- **The black box** is handed over on docking and pays its 400 SU. The purse is filled up to the bill, whatever the repair costs.
- **Brought in by Control:** the ship is whole, so the repair is left out and her first line is another. Playing the ambush again and getting away puts that right.
- **The license is the New pilot card itself,** in her words, with the name filled in. "Not yet" goes back to the port, and "Back to the license" from the powers; nothing is written before a power is chosen. A name the pilots' rules do not take is said there (the ordinary card drops it silently).
- **After the choice** her last line stands on a card; it goes on by itself once it has had time to be read, or at a press.
- **Never twice:** the record keeps which pilot is being made (`pend.id`). If the page is closed after that pilot was kept, the next start sees them in the galaxy and only clears the record.
- **`P.license`** has the galaxy's own day, not the school's.
- **The pilots' screen asked for** (`?pilots`) while a license waits: it is not used at once there, but by the next New pilot.
- **Finished once,** the record goes back to chapter 1 with all chapters open; the button says "Play the prologue again".
- **Leave** goes back to the pilots' screen where it was opened from there, or from the origins when there are pilots already; else to the game.
- **The buttons are in all nine languages** from here on; the rest since Part 7.

### Part 7. The other eight languages
1. `prologuewords.js` in all nine, and a test that no key is missing.

**Built (2026-12-31), and what was chosen where this plan was silent:**
- **A file a language** in `prologuewords/`, by the ids of `prologuewords.js`, as the Core's story has in `storywords/`. A new line goes into all eight, or `rifthelm_prologuewords_t.js` fails (the game itself says it in English).
- **What is written on a button is what she calls it.** The starport's and the map's buttons (Market, Refuel, Route) and the touch controls are in English in every language, so she says them so; the menu's entries (Telescope, Reboot) she calls by their translated names. If the starport is ever translated, these lines change with it.
- **Names stay:** Core Security, Riftborn, the Maw, the Harrow, the Dodo.
- **How she speaks:** "Sie", "vous" and "вы" in German, French and Russian, "tú" and "você" in Spanish and Portuguese, politely in Japanese and Korean; in the ambush she drops it in Japanese. Nothing says whether the pilot is a man or a woman.
- **"INOP"** is a plain word in German, Russian, Chinese, Japanese and Korean, so the joke about it is another in the last two.
- **Reading time** counts a Chinese, Japanese or Korean letter as 2.4 others, as the flight's hints do; else her lines went by twice as fast, and the ambush woke before its words.
- **The translations are Claude's,** read by no native speaker.

## Tests

- **Node** (`tests/rifthelm_prologue_t.js`): the chapters in order; each lesson finished by its event and by no other; the
  record sound and unsound; every key in the English table and none unused; both stars where the plan says, with their
  worlds, in nobody's space; the goods that gain; the second job sound as a distress mission; the graveyard's five hulls.
- **Browser** (`tests/rifthelm_prologue_browser_t.js`): the chapters by script; leaving and going on; skipping each lesson;
  no "Unbound" on any device; the signal found by keys, controller and touch; the ambush lost and tried again with the black box aboard; the license made into a pilot; the page closed between the
  choice and the pilot; six slots full; the panel clear of the lesson at 1280 × 720, on a phone and at the HUD's largest.
- **Nothing else moves:** the pilots' and the galaxy's records are the same before and after; a pilot who skips has the
  same start as before this plan.

## Risks

| Risk | What to do |
|---|---|
| It is long, and people leave | Nine checkpoints, each lesson can be skipped, and the length is measured in Part 6 before it is offered to anybody. |
| The controller talks too much | One thing at a time, two sentences for most; nothing waits for her to finish. |
| The ambush feels unfair, or fake | The way out is said twice; the numbers are tested; each try is easier. |
| Other tracks change the port, map or telescope | Lessons end on what happened, not on a button's place; a ring that finds no button is left out, and the test says so. |
| `play.js` is shared | What is new is in files of its own; events are one call each. |
| A pilot expects to keep the Dodo or the school's money | The license card says that both stay with the school. |

## Questions for the owner

None of them holds up the building: each is built as recommended unless the owner says otherwise.

1. **Her name and manner.** Controller Odile Marr, dry and kind.
   **Recommended:** as written above. Another name or tone is only words to change.
2. **Voria afterwards.** (a) As it is in the galaxy, empty. (b) A Core Security port there for everybody.
   **Recommended: (a).** (b) adds a port with no power, no currency and no missions to the real galaxy.
3. **A gift for finishing.** (a) Only the license's line on the Status screen. (b) Something small, a paint for instance.
   **Recommended: (a),** so that nobody who skips it has less.
4. **The controller and touch work (Part 2)** changes the whole game, not only the prologue.
   **Recommended: yes.** As the code reads, a player with only a controller cannot pass the first screen today, and could
   not finish chapter 4.
6. **The cutter's name,** *Harrow*, and her four days lost. **Recommended:** as written; only words.
7. **Two Riftborn among the hulks, where three dropped in before.** **Recommended:** two: each has a reason to be there,
   and the pulse's count ("five, I laid three") stays easy to follow.
5. **Difficulty and Hardcore at the license.** The owner's words go from the question to the game at once.
   **Recommended:** as planned, asked on the license just before that question, so that the choice of a power is the last
   thing asked.

## Sources

- Code read: `play.js`, `chooser.js`, `port.js`, `story.js`, `scope.js`, `career.js`, `encounters.js`, `traffic.js`,
  `touch.js`, `settings.js`, `save.js`, `masslock.js`, `duel.js`, and Flashpoint's `flashpoint.js`.
- The figures for Voria, Ixarmos, prices, cruise times and the Riftborn come from running the game's own models in node
  (day 200): `galaxy.js`, `travel.js`, `scene.js`, `economy.js`, `encounters.js`, `combat.js`.
