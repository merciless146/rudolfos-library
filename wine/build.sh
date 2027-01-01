#!/bin/sh
# Rudolf OS's own Wine, built (RudolfOS docs/plan-1.6.4.md, Part 9, item 2; .github/workflows/wine-build.yml runs it).
# Debian 13's own Wine source package with Rudolf OS's patches (RudolfOS iso/wine/patches/, in series' order) at the end of
# Debian's quilt series, built exactly as Debian builds it, its version marked +rudolfN. Run as root in a Debian trixie
# system (the workflow's containers: debian:trixie for amd64, i386/debian:trixie for i386). Publishes nothing.
#
#   build.sh deps [tools]                deb-src on, the tools below installed and Wine's build dependencies (not with
#                                        tools: enough for source, patch and key)
#   build.sh source DIR                  Debian's Wine source package into DIR; prints the source tree's path
#   build.sh patch SRC PATCHES REV       PATCHES/series' patches pushed one by one (a patch that no longer applies fails
#                                        and is named), then the version SRC's +rudolfREV, the patches' lines in its
#                                        changelog entry
#   build.sh key SRC PATCHES REV         what a build is known by: the built version and the patches' hash (12 hex)
#   build.sh build SRC OUT ARCH          dpkg-buildpackage (-b on amd64: with the arch-independent packages; -B on i386),
#                                        the .debs, .buildinfo and .changes to OUT, with SHA256SUMS
#   build.sh srcpkg SRC OUT              (Part 9, item 3) the patched source as a Debian source package (dpkg-source -b:
#                                        the +rudolf .dsc, Debian's .orig tarballs, the .debian.tar.xz holding Debian's
#                                        and Rudolf's patches) to OUT, with SHA256SUMS: what the Library publishes beside
#                                        rudolf-wine (Wine is LGPL-2.1-or-later). After patch, before any build
#   build.sh verify OUT                  the built packages installed over the Debian Wine packages this system has (as the
#                                        Library's rudolf-wine will put them); fails unless win32u (patch 0001's file)
#                                        changed. Debian's Wine must be installed first (wine64 on amd64, wine32 on i386).
#
# Stand-ins for the host test (tests/build_t.sh): DPKG_BUILDPACKAGE, DPKG.
set -eu
DEBFULLNAME=${DEBFULLNAME:-Rudolf OS Library}
DEBEMAIL=${DEBEMAIL:-merciless146@users.noreply.github.com}
export DEBFULLNAME DEBEMAIL
die() { echo "::error::$*" >&2; exit 1; }

# the patch files series names, in order (comments and blank lines skipped; a tab separates the name from its line)
series() { grep -v '^#' "$1/series" | cut -f1 | grep -v '^[[:space:]]*$' || true; }
# the line the package's description shows for each, in order
lines() { grep -v '^#' "$1/series" | grep "$(printf '\t')" | cut -f2- || true; }

case ${1:-} in
deps)
	export DEBIAN_FRONTEND=noninteractive
	for f in /etc/apt/sources.list.d/debian.sources; do
		[ -f "$f" ] && sed -i 's/^Types: deb$/Types: deb deb-src/' "$f"
	done
	apt-get update -qq
	apt-get install -y -qq --no-install-recommends dpkg-dev devscripts quilt fakeroot ca-certificates >/dev/null
	[ "${2:-}" = tools ] || apt-get build-dep -y -qq wine >/dev/null
	;;
source)
	D=${2:?DIR}; mkdir -p "$D"; cd "$D"
	apt-get source -qq wine >/dev/null
	S=$(ls -d "$D"/wine-*/ 2>/dev/null | head -1); [ -n "$S" ] || die "no Wine source tree in $D"
	echo "${S%/}"
	;;
patch)
	S=${2:?SRC}; P=$(cd "${3:?PATCHES}" && pwd); REV=${4:?REV}
	case $REV in *[!0-9]*|'') die "REV is a number";; esac
	[ -f "$P/series" ] || die "no series in $P"
	cd "$S"
	export QUILT_PATCHES=debian/patches
	[ -f debian/patches/series ] || die "$S has no quilt series (Debian's Wine is 3.0 (quilt))"
	grep -q '^rudolf/' debian/patches/series && die "$S has Rudolf's patches already"
	n=0
	for p in $(series "$P"); do
		[ -f "$P/$p" ] || die "series names $p, which is not in $P"
		mkdir -p debian/patches/rudolf; cp "$P/$p" debian/patches/rudolf/
		echo "rudolf/$p" >> debian/patches/series
		quilt push >/tmp/rudolf-wine-patch.log 2>&1 || {
			cat /tmp/rudolf-wine-patch.log >&2
			die "$p no longer applies to $(basename "$S") ($(dpkg-parsechangelog -S Version)): nothing is built"
		}
		echo "applied $p"; n=$((n+1))
	done
	[ "$n" -gt 0 ] || die "series in $P names no patch"
	V=$(dpkg-parsechangelog -S Version)
	case $V in *+rudolf*) die "$V is a Rudolf build already";; esac
	NV="$V+rudolf$REV"
	set -- "Rudolf OS's own Wine (the Library's rudolf-wine): Debian's $V with Rudolf OS's game fixes:"
	dch --newversion "$NV" --distribution trixie --force-distribution -- "$1" >/dev/null 2>&1 \
		|| die "dch could not add $NV's entry"
	lines "$P" | while IFS= read -r l; do dch --append -- "$l" >/dev/null 2>&1; done
	# Dated as Debian's own entry, not now: amd64 and i386 are built at different times, each with a changelog of its own, and
	# both put it at the same place (/usr/share/doc/libwine). Of two that differ dpkg refuses the second package, so Wine was
	# never installed (the owner's Asus, 2026-12-31)
	W=$(dpkg-parsechangelog -o1 -c1 -S Date); [ -n "$W" ] || die "Debian's changelog entry has no date"
	sed -i "0,/^ -- /s/^\\( -- .*>\\)  .*/\\1  $W/" debian/changelog
	[ "$(dpkg-parsechangelog -S Date)" = "$W" ] || die "the changelog's date did not become $W"
	[ "$(dpkg-parsechangelog -S Version)" = "$NV" ] || die "the version did not become $NV"
	echo "version $NV"
	;;
key)
	S=${2:?SRC}; P=$(cd "${3:?PATCHES}" && pwd); REV=${4:?REV}
	V=$(cd "$S" && dpkg-parsechangelog -S Version)
	case $V in *+rudolf*) ;; *) V="$V+rudolf$REV";; esac
	# the series and every file it names, in its order: the same patches give the same hash wherever they are
	H=$( { cat "$P/series"; for p in $(series "$P"); do printf '\n== %s\n' "$p"; cat "$P/$p"; done; } | sha256sum | cut -c1-12)
	echo "$V $H"
	;;
build)
	S=${2:?SRC}; O=${3:?OUT}; A=${4:?ARCH}
	case $A in amd64) W=-b;; i386) W=-B;; *) die "ARCH is amd64 or i386";; esac
	mkdir -p "$O"; O=$(cd "$O" && pwd)
	cd "$S"
	grep -q '^rudolf/' debian/patches/series || die "Rudolf's patches are not in $S (build.sh patch first)"
	DEB_BUILD_OPTIONS="nocheck parallel=$(nproc)" ${DPKG_BUILDPACKAGE:-dpkg-buildpackage} $W -uc -us >"$O/build.log" 2>&1 || {
		grep -n 'error' "$O/build.log" | head -40 >&2; tail -60 "$O/build.log" >&2; die "Wine's build failed ($A)"
	}
	D=$(dirname "$(pwd)")
	for f in "$D"/*.deb "$D"/*.buildinfo "$D"/*.changes; do [ -f "$f" ] && cp "$f" "$O/"; done
	ls "$O"/*.deb >/dev/null 2>&1 || die "no packages were built ($A)"
	(cd "$O" && sha256sum ./*.deb ./*.buildinfo ./*.changes 2>/dev/null | sed 's# \./# #' > SHA256SUMS)
	for f in "$O"/*.deb; do
		v=$(dpkg-deb -f "$f" Version)
		case $v in *+rudolf*) ;; *) die "$(basename "$f") is $v, not a +rudolf version";; esac
	done
	ls -la "$O"
	;;
srcpkg)
	S=$(cd "${2:?SRC}" && pwd); O=${3:?OUT}
	mkdir -p "$O"; O=$(cd "$O" && pwd)
	grep -q '^rudolf/' "$S/debian/patches/series" || die "Rudolf's patches are not in $S (build.sh patch first)"
	V=$(cd "$S" && dpkg-parsechangelog -S Version); case $V in *+rudolf*) ;; *) die "$S is $V, not a +rudolf version";; esac
	[ -e "$S/debian/files" ] || [ -d "$S/debian/tmp" ] && die "$S has been built in: the source package is made before the build"
	D=$(dirname "$S"); B=$(basename "$S"); SP=$(cd "$S" && dpkg-parsechangelog -S Source)
	(cd "$D" && dpkg-source -b "$B" >"$O/srcpkg.log" 2>&1) || { cat "$O/srcpkg.log" >&2; die "dpkg-source could not make the source package"; }
	dsc="$D/${SP}_$(echo "$V" | sed 's/^[0-9]*://').dsc"
	[ -f "$dsc" ] || die "no $(basename "$dsc") was made"
	cp "$dsc" "$O/"
	# every file the .dsc names (the .orig tarballs, Debian's and Rudolf's .debian.tar.xz)
	sed -n '/^Files:/,/^[^ ]/p' "$dsc" | awk 'NF == 3 {print $3}' | while read -r f; do
		[ -f "$D/$f" ] || die "the .dsc names $f, which is not in $D"; cp "$D/$f" "$O/"
	done
	rm -f "$O/srcpkg.log"
	(cd "$O" && sha256sum ./* | grep -v ' \./SHA256SUMS$' | sed 's# \./# #' > SHA256SUMS.new && mv SHA256SUMS.new SHA256SUMS)
	ls -la "$O"
	;;
verify)
	O=$(cd "${2:?OUT}" && pwd); DPKG=${DPKG:-dpkg}
	U=$(find /usr/lib/x86_64-linux-gnu/wine /usr/lib/i386-linux-gnu/wine /usr/lib/wine -name win32u.so -path '*unix*' 2>/dev/null | head -1)
	[ -n "$U" ] || die "no win32u.so from Debian's Wine: install wine64 (amd64) or wine32 (i386) first"
	before=$(sha256sum "$U" | cut -d' ' -f1)
	debs=""
	for d in "$O"/*.deb; do
		p=$(dpkg-deb -f "$d" Package)
		dpkg-query -W -f '${Status}' "$p" 2>/dev/null | grep -q 'ok installed' && debs="$debs $d"
	done
	[ -n "$debs" ] || die "none of the built packages is installed here"
	echo "installing:$debs"
	# shellcheck disable=SC2086
	$DPKG -i $debs
	after=$(sha256sum "$U" | cut -d' ' -f1)
	echo "$U: $before (Debian's) -> $after"
	[ "$before" != "$after" ] || die "win32u.so is unchanged: the built Wine is not the patched one"
	;;
*)
	sed -n '2,24p' "$0"; exit 2;;
esac
