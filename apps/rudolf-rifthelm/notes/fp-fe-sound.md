# Flashpoint: what was silent is heard, and what was heard is captioned
Raises: Flashpoint

Stage D, Part D10, item 1 (docs/plan-flashpoint-stage-d.md), its second pull request: sound and captions, as the review's table lists them.

**Heard now:** a weapon changed (a sidearm quick and light, a large weapon slower and heavier); a grenade thrown, one's own or within 20 m;
a thrown grenade striking the ground (only a launcher's was heard before), softer with each bounce and silent as it rolls; a ledge climbed;
shots stopped by the Dreadnought's shield; the Riftborn taking the seed up; the battle's end: four notes rising when it is won, three
falling when it is lost, one held for a draw. All made as they play, like the rest: no recordings.

**Captioned now,** each with where it is: the Dreadnought's turrets, sentry turrets, a lance loosed, a Harrow's scream, a spore glob
bursting, claws near by, a neutron lancer charged, a grenade landing, the Dreadnought's shield, the seed taken up. Ten new texts, in all
nine languages. What goes on and on (turrets, sentries, claws, the shield) is captioned once in five seconds, so that it does not push the
other captions off.

In the battle itself one thing is new: a thrown grenade's landing is told (`bounce`, with how hard), decided by the host and sent to guests
with the other events. Nothing of the balance changes.

**A save is shorter** (Rifthelm): "Check the games" was red on main since the music's settings came in, because a new pilot's save had
grown past the 1,500 bytes `rifthelm_save_t` allows (1,508 to 1,526). The limit stands. The chat, hints, wing and shipyard settings are now left out
of a save while they are as they begin, and come back the same.

Tests: `flashpoint_sounds_t` (4, new), `flashpoint_sounds_browser_t` (9, new), `rifthelm_save_t` 3b (new; 20).
