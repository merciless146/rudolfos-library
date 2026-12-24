/* What the tests' "no errors" checks leave out: one notice of Chromium's own, by its exact words and nothing else.
   Chromium says it when a page in another site's frame, as every game is on the desktop, calls focus() before the first
   click there. The games do: each dialog puts the keyboard on its first button, for those who play without a mouse. The
   call is then ignored, and nothing else happens; on the desktop the frame has the keyboard from the click that opened
   the game. (A blank framed page with one focus() call says the same, so it is not the game kit's or a game's fault.) */
const FOCUS = 'Permissions policy violation: focus-without-user-activation is not allowed in this document.';
module.exports = {FOCUS, notice: text => String(text).trim() === FOCUS};
