/* What the tests' "no errors" checks leave out: one notice of Chromium's own, by its exact words and nothing else.
   Chromium says it when a page in another site's frame, as every game is on the desktop, calls focus() before the first
   click there. The games do: each dialog puts the keyboard on its first button, for those who play without a mouse. The
   call is then ignored, and nothing else happens; on the desktop the frame has the keyboard from the click that opened
   the game. (A blank framed page with one focus() call says the same, so it is not the game kit's or a game's fault.) */
const FOCUS = 'Permissions policy violation: focus-without-user-activation is not allowed in this document.';
/* And one of the game's own asking: Rifthelm asks for the list of its world maps (a package of their own: rudolf-rifthelm-maps)
   when a world that has a map comes near, at High and at Ultra. A test's server has no such package, as a computer without it
   has none, and the game then draws the world without a map. Chromium says so twice: that the list could not be fetched, by
   its address, and after it that a resource failed to load, without one. Only as many of the second are left out as there
   were of the first. */
const MAPS = /^Access to fetch at '[^']*\/(rudolf-rifthelm-maps\/www|maps)\/list\.json' from origin /, FAILED = 'Failed to load resource: net::ERR_FAILED';
let maps = 0;
module.exports = {FOCUS, MAPS, notice: text => { const t = String(text).trim(); if (t === FOCUS) return true; if (MAPS.test(t)) { maps++; return true } if (maps > 0 && t === FAILED) { maps--; return true } return false }};
