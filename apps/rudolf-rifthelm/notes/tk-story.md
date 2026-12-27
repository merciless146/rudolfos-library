# The Core's story: its frame is in (nothing of it shows yet)

The Core plan's step M6.3 (docs/plan-rifthelm-core.md, "How it's built"; track K of the owner's tracks of 2026-12-26).

- **Nothing changes in play yet.** This is the frame the Core's story, "The Lock", will be built on. The story stays closed
  until its acts are written (the plan's steps M6.4 on): no Steward speaks, no journal shows, and a save holds nothing of it.
- What is in, ready for the acts: the story's place in the save; its twelve missions with what starts and finishes each; the
  journal (on the starport's Status screen and the pause screen, with a route to the place a mission names); the Steward
  contact at Precursor anchorages; and the story's places, the same in every game: three vaults in the Core's ruins round
  the Maw, the Lock at the Maw, and the anchorages that will wake near each vault.
- To try it as it stands, open the game with `?story=1` added to its address: dock at a Precursor anchorage in the Rift with a
  lodestone aboard, and hear the Steward on the Contacts screen. That begins the journal. Nothing past that first step can be
  played yet.

**What was chosen where the plan was silent**
- **Closed until the acts exist.** M6.3 is the frame only; with it open, a pilot would hear the Steward and then hold a
  mission no part of the game can advance. One switch opens it (`story.js` `STORY.open`), and M6.4 should turn it on.
- **Twelve missions for the plan's thirteen.** "The anchorages wake" (the plan's mission 7) asks nothing of the pilot: it is
  what opening a vault does, so it is an effect of the vaults' missions and a line in the journal, not a mission.
- **"The tide rises" ends with the setting of the Lock**, as "for as long as Act III lasts" says; "Leave it" keeps it
  running. The Lock can't be set before the Echo is beaten.
- **The vaults:** three ways out from the Maw, a third of a turn apart, 1.1 pc off; at each, the nearest Core ruin system
  with a ruin site that can be landed at (a ruin field, or an outlying ruin where the ruin world itself can't be landed
  on). They are Nyo, Gemarbreax and Ishivin. Found from the galaxy's own data in under a second, the same every time.
- **The anchorages that wake:** two to four stars with worlds within 0.12 pc of each vault, by a draw of their own. No
  port stands there yet: making them havens is Act II's.
- **The story's text** is in English, each line under a key (the owner's question 7 is open; the plan recommends English
  first). The pause screen's heading, "Journal", is in all nine languages, as that screen is translated.
- **Not here, as they are acts' content:** the Steward's words, reading lodestones, the Riftborn on the near side, the
  vaults' sites and guardians, patrons' help and the rival, the tide's odds, the Lock and the Echo in space, the endings'
  effects. The frame has the events each of them will send (`story.js` `event`).

**Tests**
- `tests/rifthelm_story_t.js`, 35: the places (the same every run, each vault a Core ruin system with a site to land at,
  spread round the Maw); closed by default; the Steward; every mission's trigger firing once and in order through a save
  and a read-back at every step; a bearing lost and taken back; leaving the Lock unset; the state under 200 bytes; the
  seven mission kinds; the patrons' eligibility; an unsound save made sound; nothing else moved.
- `tests/rifthelm_story_browser_t.js`, 11, in Chromium: closed as shipped (no Steward, no journal, nothing saved); opened,
  the Steward silent and then heard, the journal on the Status and pause screens, a route to the journal's place, the save.
