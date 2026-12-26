# Sectors: a named 100 pc grid over the galaxy, and unclaimed systems named by it

The owner, 2026-12-25: "'Sectors' will be defined 100x100x100 parsec 3D regions of the galaxy based on a cubic grid over the galaxy
map. This grid can be toggled on and off in the galaxy map for measurement purposes and each sector will be given taxonomically-based
name. (i.e. Canis Sector, Felis Sector, Homo Sector, Pongo Sector, etc.) Star systems that are wild/unclaimed will be given a default
name following the sector they are within, adding their defined x/y/z coordinates based on where they are within a 3D sector."

- **Sectors:** cubes 100 pc on a side on a grid through the galaxy's centre; the galaxy lies in 6 by 6 by 4 of them, 144, each named
  for a genus. The eight round the centre are Canis, Felis, Homo, Pongo, Panthera, Ursus, Equus and Bos; the names go on outwards
  from there. A sector's name never changes.
- **The map's Grid button** (beside Route) draws the layer of sectors the view is in, their names at their middles, the view's own
  sector outlined; pressed again it is gone. The choice is kept with the settings. A star's card names its sector and its place in it.
- **Unclaimed systems** (in no power's space and on no front; not the Rift's stars, nor the Maw) are shown by their sector and their
  x, y and z in it in hundredths of a parsec: "Canis Sector 4512-0731-9980" (the owner: "[Name] Sector [Designation]"), its worlds "Canis Sector 4512-0731-9980 b". Systems in a power's
  space or on a front keep their own names.
- **Nothing in a save changes.** A star's generated name seeds its worlds' orbits, spins and rings and keys every record (surveys,
  landings, colonies), so the game still works with it; the sector name is written in its place where text is shown: the ship's
  messages, the HUD, the navigation list, the telescope, the star map and the orrery.
- Not yet: the port screens of a colony built in an unclaimed system, and chat, still show the generated name. The Grid button's
  word is in nine languages; the sectors' names are the same in all.

Tests: `rifthelm_sectors_t.js` (14) and `rifthelm_sectors_browser_t.js` (10), new.
