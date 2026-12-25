# Typed chat in Flashpoint: in the lobby and in battles with other people
Raises: Flashpoint

Stage D, Part D11, step 2, its second half (docs/plan-flashpoint-stage-d.md): what Rifthelm's wings and duels have had since 0.9.112. In a
room, / opens a line and \ opens it on the other channel (both in Settings, Controls), with a Chat button on every card and among the touch
controls. Instance is everyone in the room, both sides; Team is one's own side, from the lobby on. Mute and Block are on every name in the
open line, and the host can silence somebody for everyone. "Filter profanity in chat" is a checkbox in Settings, on at first; it hides rude names
too, wherever a person's name is shown. Links and markup show as text. Where the relay carries no chat, nothing shows.

While the line is open the soldier has none of the keys and the mouse is let go of; the battle goes on behind it. A player who had
given / or \ to something of their own keeps it, and chat waits for a key.

Found on the way: the relay knew a guest's side only once their page had drawn the battle, so a Team line in the lobby would have been
refused, and after a change of side would have gone to the old side: the host's game now tells it at once.

Tests: `flashpoint_chat_t.js` (15, through the relay's own code), `flashpoint_chat_browser_t.js` (25, three and four pages through the Node relay).
Not tried on Rudolf OS itself, nor with an input method (Chinese, Japanese, Korean).
