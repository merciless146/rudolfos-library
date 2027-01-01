# Rudolf OS's own Wine: the build

RudolfOS `docs/plan-1.6.4.md`, Part 9, item 2. Debian 13's own Wine, rebuilt with Rudolf OS's game fixes, for the Library's
`rudolf-wine` package (item 3: `apps/rudolf-wine`, below). The patches and their tests live in RudolfOS (`iso/wine/patches/`,
`iso/wine/tests/`, checked there by `wine-patch-check.yml`); this folder builds the packages from them.

- `build.sh` — each step, run as root in a Debian trixie system: `deps`, `source` (`apt-get source wine`), `patch` (the
  patches at the end of Debian's quilt series in `series`' order; a patch that no longer applies fails and is named; the
  version becomes Debian's `+rudolfN`, the changelog entry listing each fix's line from `series`), `key` (the version and a
  12-character hash of the patches), `build` (`dpkg-buildpackage -b` on amd64, `-B` on i386, as Debian builds it; the
  .debs, .buildinfo, .changes and `SHA256SUMS`), `verify` (the built packages installed over the Debian Wine packages the
  system has, win32u checked to have changed), `srcpkg` (the patched source as a Debian source package: the `+rudolf`
  .dsc, Debian's .orig tarballs and the .debian.tar.xz holding Debian's and Rudolf's patches, for publishing).
- `tests/build_t.sh` — `build.sh`'s own test on a stand-in source package (31 cases; needs quilt, devscripts, dpkg-dev).
- `tests/package_t.sh` — the package (33 cases with `RUDOLFOS=` a RudolfOS checkout, as root): `wine-fetch.py`'s
  choice of build, `debspkg.py` and `publish.sh` making it (only PKGINFO, debs/ and source/; the build's version and package
  list; the fixes in the description; reproducible; refused builds publish nothing), the catalog, and RudolfOS's own rpk
  installing it. Run by `check.yml`.
- `../.github/workflows/wine-build.yml` — **Rudolf's Wine, built**: the plan (patches applied to Debian's current Wine
  source), then amd64 and i386 each built in a Debian trixie container, installed over Debian's Wine and checked (on amd64
  also patch 0001's own test, upright), kept as the run's artifacts `rudolf-wine-VERSION-HASH-ARCH` for 90 days. Weekly
  (Tuesday 05:41 UTC) it builds again when Debian's Wine or the patches changed, so no kept artifact has that version and
  hash. By hand: the RudolfOS branch the patches come from, the `+rudolf` number, and "build even if built".
  The plan also keeps the source (`build.sh srcpkg`, the patches and the RudolfOS commit) as `...-source`. Only main's own
  builds count as built (a pull request's are never published); one expiring within 8 days is built again. It publishes
  nothing and uses no secret.

## The package: `rudolf-wine` (item 3)

`apps/rudolf-wine/PKGINFO` is a template (`kind = debs`, `debian = 13`, `main = wine wine64 wine32:i386`). When "Rudolf's
Wine, built" finishes on main (and at every other publish), `publish.yml` runs `tools/wine-fetch.py`: the newest run of it on
main, of this repository, started by the schedule or by hand, that kept all three artifacts. `tools/debspkg.py` checks the
build (every file against its SHA256SUMS; one `+rudolf` version; amd64, i386 or all; the source package of that version; the
patches from RudolfOS main) and lays out the package: `PKGINFO` (the version and `debs =` from the build, the fixes' lines from
the patches' `series` in its description), `debs/` (every package both builds made, debug symbols left out) and `source/`
(Rudolf's patches, their series, the RudolfOS commit, and `SOURCE.txt` naming the full source). The Library's key signs it like
every package. The full source goes to the site as `source/rudolf-wine-VERSION-src.tar.xz`. A build whose amd64 and i386 packages
share a file that differs is left out too (Debian refuses to install the two together: +rudolf1's changelogs, dated when each was
built; the changelog now has the date of Debian's own entry). With no build kept, rudolf-wine is
left out of that publish (a warning) and the rest is published. The site is refused past 900 MB (GitHub Pages takes 1 GB;
with rudolf-wine it is about 300 MB).

On a Rudolf OS computer, rpk checks the Library's signature and hands the packages to Rudolf OS's Debian (RudolfOS 1.6.4
Part 9, item 4: `rudolf-debian debs`), pinned above Debian's own Wine; removing the package gives Debian's back.

Wine is LGPL-2.1-or-later: Debian's source package and the patches are published with the package (above), and each patch
is also sent to WineHQ (the owner's step).
