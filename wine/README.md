# Rudolf OS's own Wine: the build

RudolfOS `docs/plan-1.6.4.md`, Part 9, item 2. Debian 13's own Wine, rebuilt with Rudolf OS's game fixes, for the Library's
`rudolf-wine` package (item 3; not here yet). The patches and their tests live in RudolfOS (`iso/wine/patches/`,
`iso/wine/tests/`, checked there by `wine-patch-check.yml`); this folder builds the packages from them.

- `build.sh` — each step, run as root in a Debian trixie system: `deps`, `source` (`apt-get source wine`), `patch` (the
  patches at the end of Debian's quilt series in `series`' order; a patch that no longer applies fails and is named; the
  version becomes Debian's `+rudolfN`, the changelog entry listing each fix's line from `series`), `key` (the version and a
  12-character hash of the patches), `build` (`dpkg-buildpackage -b` on amd64, `-B` on i386, as Debian builds it; the
  .debs, .buildinfo, .changes and `SHA256SUMS`), `verify` (the built packages installed over the Debian Wine packages the
  system has, win32u checked to have changed).
- `tests/build_t.sh` — `build.sh`'s own test on a stand-in source package (23 cases; needs quilt, devscripts, dpkg-dev).
- `../.github/workflows/wine-build.yml` — **Rudolf's Wine, built**: the plan (patches applied to Debian's current Wine
  source), then amd64 and i386 each built in a Debian trixie container, installed over Debian's Wine and checked (on amd64
  also patch 0001's own test, upright), kept as the run's artifacts `rudolf-wine-VERSION-HASH-ARCH` for 90 days. Weekly
  (Tuesday 05:41 UTC) it builds again when Debian's Wine or the patches changed, so no kept artifact has that version and
  hash. By hand: the RudolfOS branch the patches come from, the `+rudolf` number, and "build even if built".
  It publishes nothing and uses no secret.

Wine is LGPL-2.1-or-later: when the package is published (item 3), Debian's source package and the patches go with it
(`source/`), and each patch is also sent to WineHQ.
