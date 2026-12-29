# Notes: one file for each pull request

A pull request that changes what Rifthelm or Flashpoint ships (`www/`, `maps/`, `PKGINFO`, or `lib/gamekit/gamekit.js`) adds **one
new file here** and **changes no version number**: not in `PKGINFO`, `play.js` or `flashpoint.js`. The numbers are counted
from these files when the Library is published (`tools/release.py`), one higher for each. So open pull requests no longer
clash over a number or a note.

Name it after your branch, so that no one else has it: `fp-d6-modes.md` (lower-case letters, digits and `-`).

```
# What changed, in one line
Raises: Flashpoint

What it does, what was found, the tests with their counts.
```

- **`Raises: Flashpoint`** only when Flashpoint itself changed; without that line only Rifthelm's number rises.
- **Never take out or rename** a note that is in main: the version would go down. A revert keeps the note it reverts and
  adds one of its own.
- In code and tests, name the plan's part, not a version: you do not know yours until it is merged. A test that needs the
  version reads it.
- New words in `fp-strings.js` go beside the words they belong with, not at the top of the list, where everyone's would meet.
- `python3 tools/release.py list rudolf-rifthelm` shows the notes with the version each came in; `version` what this tree
  would be published as; `check rudolf-rifthelm origin/main` what GitHub checks.
- A bigger step (0.10.0, 1.0.0) is the owner's: raise the base in `PKGINFO` and `play.js` (Flashpoint's in
  `flashpoint.js`). Only then may the old notes be moved into `docs/plan-rifthelm.md`.

Notes up to Rifthelm 0.9.119 and Flashpoint 0.39.0 are in `docs/plan-rifthelm.md`.
