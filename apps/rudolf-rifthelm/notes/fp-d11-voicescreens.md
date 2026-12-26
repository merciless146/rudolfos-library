# Voice in Rifthelm and Flashpoint: talking to your wing, your duel and your battle
Raises: Flashpoint

Stage D, Part D11, step 3, its last part (docs/plan-flashpoint-stage-d.md). Where people play together by a code or on a home network they can now
talk: Turn voice on is in the open chat, with a sentence saying who hears whom, and it is off again when they leave. Rudolf OS (1.6.5) asks once
whether the game may use the microphone. Hold ] (or Mouse 4) for the team, Insert (or Mouse 5) for the system or the instance; a TALK button on
touch; or, by a setting, the microphone open, which sends speech and not a steady noise, to the team only. A mark shows whenever the microphone is
open, over every screen, with the names of those who talk. Each speaker has a loudness of their own; Mute and Block silence their voice too; the
host's Silence as well. The game's sound goes a little lower while others speak. Nothing of it shows where the relay carries no voice, nor in a
quick match.

Tests: `rifthelm_voiceui_t.js` (10), `rifthelm_talk_browser_t.js` (21, a wing of three and a duel with a phone), `flashpoint_talk_browser_t.js` (15,
the lobby, a battle, a phone), with a stand-in for the desktop's microphone. Not tried with a real one, nor on Rudolf OS itself.
