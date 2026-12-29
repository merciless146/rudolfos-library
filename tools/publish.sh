#!/bin/sh
# Build every app in apps/ into a signed package and write the signed index and the catalog into SITE.
#   tools/publish.sh KEYFILE SITE [SERIAL]
# KEYFILE: the Library's private key (raw base64, after keycheck.py). Packages are reproducible (fixed times and owners),
# so an unchanged app gives the same bytes, and computers do not download it again. GPL-2.0-or-later.
# (RudolfOS 1.6.4 Part 9, item 3) A package of Debian packages (kind = debs: rudolf-wine) is made from its build, which
# DEBS_BUILDS/NAME holds (tools/wine-fetch.py's folder; laid out by tools/debspkg.py); without one it is left out of this
# publish, said in a warning.
# (RudolfOS 1.6.4 Part 18, item 6) DVD playback (kind dvdcss: rudolf-dvdcss) is signed from the folder tools/dvdcsspkg.sh laid
# out BEFORE the key was written (publish.yml: TinyCC's build never runs beside the Library's key), which DVDCSS_BUILT/NAME
# holds; without one it is left out of this publish, said in a warning. The spelling add-ons (rudolf-spell-*) the same way:
# SPELL_BUILT, tools/spellpkg.sh.
set -e
KEY=$1; SITE=$2; SERIAL=${3:-$(date -u +%Y%m%d%H%M)}
HERE=$(cd "$(dirname "$0")" && pwd); TOP=$HERE/..
mkdir -p "$SITE/source"
for a in "$TOP"/apps/*/; do
	n=$(basename "$a"); v=$(sed -n 's/^version *= *//p' "$a/PKGINFO")
	if grep -Eq '^kind *= *debs *$' "$a/PKGINFO"; then
		if [ -z "${DEBS_BUILDS:-}" ] || [ ! -d "$DEBS_BUILDS/$n" ]; then
			echo "::warning title=$n::no build of $n to publish: it is left out of this publish"; continue
		fi
		T=$(mktemp -d); python3 "$HERE/debspkg.py" "$a" "$DEBS_BUILDS/$n" "$T/p" "$SITE"
		python3 "$HERE/rpk-tool.py" build "$T/p" "$SITE/$n.rpk" --key "$KEY"
		rm -rf "$T"; continue
	fi
	if grep -Eq '^kind *= *dvdcss *$' "$a/PKGINFO"; then
		D=${DVDCSS_BUILT:-}/$n
		if [ -z "${DVDCSS_BUILT:-}" ] || [ ! -f "$D/PKGINFO" ]; then
			echo "::warning title=$n::$n was not laid out (tools/dvdcsspkg.sh, DVDCSS_BUILT): it is left out of this publish"; continue
		fi
		cmp -s "$D/PKGINFO" "$a/PKGINFO" && cmp -s "$D/config.h" "$a/config.h" || { echo "$n: the laid-out package is not apps/$n's"; exit 1; }
		python3 "$HERE/rpk-tool.py" build "$D" "$SITE/$n.rpk" --key "$KEY"
		for s in "$D"/source/*-src.tar.xz; do cp "$s" "$SITE/source/$n-$v-src.tar.xz"; done
		continue
	fi
	# (RudolfOS 1.6.4 Part 21, item 16) a spelling add-on is signed from the folder tools/spellpkg.sh laid out before the key was written
	if grep -Eq '^spell *=' "$a/PKGINFO"; then
		D=${SPELL_BUILT:-}/$n
		if [ -z "${SPELL_BUILT:-}" ] || [ ! -f "$D/PKGINFO" ]; then
			echo "::warning title=$n::$n was not laid out (tools/spellpkg.sh, SPELL_BUILT): it is left out of this publish"; continue
		fi
		cmp -s "$D/PKGINFO" "$a/PKGINFO" || { echo "$n: the laid-out package is not apps/$n's"; exit 1; }
		T=$(mktemp -d); cp -r "$D/." "$T/"; rm -rf "$T/source"
		python3 "$HERE/rpk-tool.py" build "$T" "$SITE/$n.rpk" --key "$KEY"; rm -rf "$T"
		cp "$D/source/$n-$v-src.tar.xz" "$SITE/source/"; continue
	fi
	T=$(mktemp -d); cp "$a/PKGINFO" "$T/"; cp -r "$a/www" "$T/www"
	# games: the shared game kit (lib/gamekit), copied into each game whose page loads it, so a package has everything
	grep -qs 'src="gamekit.js"' "$a/www/index.html" && cp "$TOP/lib/gamekit/gamekit.js" "$T/www/gamekit.js"
	# Rifthelm's world maps (apps/NAME/maps, tools/worldmaps.py): kept beside www, so that each test's copy of the page does not
	# take them along, and packed as www/maps
	[ -d "$a/maps" ] && cp -r "$a/maps" "$T/www/maps"
	# a game whose version is counted from its notes (apps/NAME/notes, tools/release.py)
	[ -d "$a/notes" ] && python3 "$HERE/release.py" stamp "$n" "$T"
	python3 "$HERE/rpk-tool.py" build "$T" "$SITE/$n.rpk" --key "$KEY"
	rm -rf "$T"
	# the corresponding source of compiled programs, published next to the package (GPL)
	[ -d "$a/source" ] && for s in "$a"/source/*.tar.xz; do cp "$s" "$SITE/source/$n-$v-src.tar.xz"; done
done
# 1.5.9: the revocations go into the signed package list; the developers' certificates are published beside it
[ -f "$TOP/revoked.txt" ] && cp "$TOP/revoked.txt" "$SITE/revoked.txt"
python3 "$HERE/rpk-tool.py" index "$SITE" --key "$KEY" --serial "$SERIAL"
rm -f "$SITE/revoked.txt"
mkdir -p "$SITE/dev"; for c in "$TOP"/dev/*.cert; do [ -f "$c" ] && cp "$c" "$c.sig" "$SITE/dev/"; done
python3 "$HERE/catalog.py" "$TOP/apps" "$SITE"
cp "$TOP/keys.txt" "$SITE/keys.txt"
# (1.6.4 Part 9, item 3) GitHub Pages publishes a site of 1 GB at most: stop well before it, rather than fail half-published
MB=$(du -sm "$SITE" | cut -f1); echo "the site: $MB MB"
[ "$MB" -le "${SITE_MAX_MB:-900}" ] || { echo "::error::the site is $MB MB, past ${SITE_MAX_MB:-900} MB (GitHub Pages takes 1 GB): a large package must move to a release (RudolfOS plan-1.6.4 Part 9, item 3)"; exit 1; }
