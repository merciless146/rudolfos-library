# Rudolf OS Library

Apps made for [Rudolf OS](https://github.com/merciless146/RudolfOS) that not every computer needs. They are kept out of
the system and installed from the App Store's **Rudolf OS Library** tab. It works like Flathub, for Rudolf OS's own apps.

Published at **https://merciless146.github.io/rudolfos-library/**:
- `index.txt` and `index.sig`: the signed package list rpk reads;
- `<name>.rpk`: the packages;
- `catalog.json`: titles, icons, descriptions and sizes, for the App Store;
- `source/`: the source of compiled programs;
- `keys.txt`: the Library's public key.

## Apps

| | Package | What it is | Licence |
|---|---|---|---|
| 🎯 | `rudolf-quake` | Quake's engine with the free LibreQuake game data (and the engine's source) | GPL-2.0-or-later, BSD-3-Clause |
| 🌙 | `rudolf-nightflight` | Night Flight: Rudolf's bullet-hell flight (stages 1-2 and their bosses so far), replays | GPL-2.0-or-later |
| 🧩 | `rudolf-logicpack` | Logic Pack: Sudoku, Picture Grid (nonograms) and Cages, made without end, each with one answer; hints, notes, Daily puzzles | GPL-2.0-or-later |
| 🧱 | `rudolf-blockdrop` | Block Drop: a falling-blocks puzzle with prisms that burst a whole colour and set off chains; Classic, Relaxed and Daily | GPL-2.0-or-later |
| ⛏️ | `rudolf-faultlines` | Fault Lines: a logic puzzle (clear the ground without opening a fault), with a Daily field | GPL-2.0-or-later |
| 🌌 | `rudolf-rifthelm` | Rifthelm (Single-Player Alpha Build; formerly Ember Reach): a whole galaxy to fly, trade, fight, explore, mine and settle, out to the Rift beyond the Maw; and Flashpoint, its ground game, in the same app, with its first battle against bots | GPL-2.0-or-later |
| 🗺️ | `rudolf-rifthelm-maps` | Rifthelm's 3,072 world maps, a package of their own that Rifthelm brings along (`with` and `for` in the two PKGINFOs; Rudolf OS 1.6.5), so that the game's updates do not send them again | GPL-2.0-or-later |
| 🎹 | `rudolf-sequencer` | Sequencer: music made on a note grid with Rifthelm's synthesized instruments and a drum kit; songs saved as MIDI, and as WAV or MP3 sound with the song kept inside so that it opens again as notes | GPL-2.0-or-later, LGPL-3.0 (lamejs) |
| 🕹️ | `rudolf-emu` | Emu's Nintendo DS (DeSmuME), SNES (LakeSnes), NES (FCEUmm), Genesis / Mega Drive (ClownMDEmu) and PlayStation (PCSX-ReARMed) cores, as WebAssembly. No games, BIOS files or keys | GPL-2.0-or-later, MIT, AGPL-3.0-or-later |
| 📀 | `rudolf-dvdcss` | DVD playback (libdvdcss): TinyCC's bundle, the libdvdcss version to fetch and VideoLAN's SHA-256 for it; libdvdcss itself is fetched from VideoLAN and built on the computer, confined, when an administrator installs it from the Media Player. Never in the catalog; no libdvdcss here (`dvdcss/`) | LGPL-2.1-or-later, GPL-2.0-or-later |
| 🔤 | `rudolf-spell-*` | Spelling for Oracle in German, English (UK), Spanish, French, Italian, Portuguese (Brazil, Portugal), Dutch, Polish, Swedish, Norwegian, Russian, Czech, Greek, Romanian and Turkish: Ubuntu's hunspell word lists in Chromium's format (US English is in Rudolf OS) | each list's own, in its PKGINFO |
| 🍷 | `rudolf-wine` | Wine with Rudolf OS's game fixes: Debian 13's own Wine rebuilt with Rudolf OS's patches (a package of Debian packages, given to Rudolf OS's Debian; `wine/`) | LGPL-2.1-or-later |

## Layout

```
apps/<name>/PKGINFO     name, version, kind, title, summary, description, icon, category, license, homepage; (Rudolf OS
                        1.6.5) with = the add-ons it brings along, for = the packages an add-on belongs to
apps/<name>/www/        the files, served by Rudolf OS at /pkg/<name>/www/
apps/<name>/notes/      (rudolf-rifthelm) one file for each pull request; the version is counted from them (tools/release.py)
apps/<name>/source/     (programs built from source) the corresponding source, published as source/<name>-<version>-src.tar.xz
apps/rudolf-wine/       (kind debs) only a PKGINFO template: the package is made from wine-build.yml's newest build on main
                        (tools/wine-fetch.py, tools/debspkg.py), its source published beside it
apps/rudolf-dvdcss/     (kind dvdcss) PKGINFO (dvdcss = the libdvdcss version, dvdcss_sha256 = VideoLAN's SHA-256 for it, glibc,
                        arch) and config.h; the package is laid out by tools/dvdcsspkg.sh with RudolfOS's iso/systools/
                        tccbundle.sh (TinyCC's bundle, its source published beside it) before the key is written
apps/rudolf-spell-*/    only PKGINFO (spell = CODE FILE PACKAGE LIST, spell_sha256): the dictionary is made by tools/spellpkg.sh from
                        Ubuntu's hunspell packages before the key is written, the word list published beside it as its source
dvdcss/                 check.sh (with compare.c, driver.c): VideoLAN's release of the pinned version checked against the
                        package (the pin, the build by RudolfOS's own rpk and rudolf-dvdcss, configure's config.h, TinyCC's
                        bytes against GCC's); dvdcss-check.yml runs it on changes and weekly, keeping nothing it downloads
lib/gamekit/            rudolf-gamekit: input, window shapes, saves and pausing shared by the games; copied into each
                        game whose index.html loads gamekit.js when the Library is built
wip/<game>/             games still being made (not built or published until they move to apps/)
docs/                   plans for games in the works (docs/plan-rifthelm.md: Rifthelm, released as an alpha; docs/plan-flashpoint.md: Flashpoint, its ground game)
tests/                  each game's browser test (Chromium, in a sandboxed frame as the desktop opens it)
wine/                   Rudolf OS's own Wine, built from Debian 13's with RudolfOS's iso/wine/patches (wine/README.md)
tools/                  rpk-tool.py (from RudolfOS iso/pkgtools), publish.sh, release.py, catalog.py, keycheck.py, wos-stats.py,
                        wine-fetch.py and debspkg.py (rudolf-wine)
site/                   the Library's web page
.github/workflows/publish.yml   builds, signs and publishes on every change to main
.github/workflows/check.yml     runs the games' tests and rudolf-wine's (wine/tests) on pull requests
.github/workflows/dvdcss-check.yml checks DVD playback against VideoLAN's release (dvdcss/check.sh)
.github/workflows/wine-build.yml builds Rudolf's Wine (amd64, i386, its source) weekly when Debian's changes; publishes
                        nothing itself: publish.yml makes rudolf-wine from its newest build on main when it finishes
```

## Games

Rudolf OS's own games (the plan: `docs/plan-games.md` in RudolfOS) are `webapp` packages. Each loads `gamekit.js`
(`lib/gamekit`), which gives it keyboard, mouse, touch and controller input as one set of actions, a canvas that fits any
window shape (phones upright included, for Rudolf OS 1.6.0), saves kept by the desktop with export and import as a file,
and pausing when the window is hidden or the computer locks. The desktop opens a game in a sandboxed frame and answers
the kit's messages (`{rudolfGame: 1, op: 'hello' | 'load' | 'save'}`; it sends `pause`, `resume` and `settings`).
Test a game with `node tests/<game>_t.js` (Playwright).

Packages are read-only squashfs images with an Ed25519 signature (`rpk1 ` + the SHA-256 of the image). They are
reproducible: an app that did not change gives the same bytes, so computers do not download it again.

## Publishing a new version

1. Change the app's files and raise `version` in its `PKGINFO`. **Rifthelm and Flashpoint are different:** change no version
   and add one file to `apps/rudolf-rifthelm/notes/` (its README.md says how); `tools/release.py` counts the version from them.
2. Merge to main. The **Publish the Library** workflow builds, signs and publishes. Computers see the update in the
   App Store's Updates.

## Keys

The Library has its **own** key. Rudolf OS trusts it for apps only (`/etc/rudolf/library-keys`), never for system
updates. A stolen Library key could not change the operating system.
- The public key is in `keys.txt`.
- The private key is only in this repository's secret `RPK_LIBRARY_KEY`, and offline with the owner.
- The workflow checks that the secret matches `keys.txt` before it signs anything.

Never commit a private key (`*.pem`, `*.key`).
