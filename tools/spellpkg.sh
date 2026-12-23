#!/bin/sh
# Lay out the spelling add-ons (rudolf-spell-*; RudolfOS docs/plan-1.6.4.md Part 21, item 16): each language's word list from
# Ubuntu's hunspell package, made into Chromium's own dictionary format by its converter (Qt WebEngine's copy of convert_dict), so
# Oracle checks that language without asking Google for the dictionary.
#   tools/spellpkg.sh APPS OUT     OUT/NAME/{PKGINFO,LICENSE.txt,spell/CODE/FILE.bdic,source/...-src.tar.xz}
# PKGINFO's lines:  spell = CODE FILE DEBIAN-PACKAGE LIST   and  spell_sha256 = the dictionary's (a changed word list needs a new
# version; one that does not match is left out, with a warning). Run BEFORE the Library's key is written. Needs the packages
# `tools/spellpkg.sh debs APPS` prints. GPL-2.0-or-later.
set -e
row() { sed -n "s/^$2 *= *//p" "$1/PKGINFO" | head -1; }
if [ "$1" = debs ]; then echo "qtwebengine5-dev-tools libqt5webengine-data"; for a in "$2"/rudolf-spell-*/; do set -- "$1" "$2" $(row "$a" spell); echo "$5"; done; exit 0; fi
APPS=$1; OUT=$2; CV=${CONVERT_DICT:-/usr/lib/qt5/bin/qwebengine_convert_dict}; HUN=${HUNSPELL_DIR:-/usr/share/hunspell}; DOC=${DOC_DIR:-/usr/share/doc}; LIC=/usr/share/common-licenses
for a in "$APPS"/rudolf-spell-*/; do
	a=${a%/}; n=${a##*/}; v=$(row "$a" version); set -- $(row "$a" spell); c=$1 f=$2 p=$3 l=$4; D=$OUT/$n; rm -rf "$D"
	[ -n "$l" ] && [ -f "$HUN/$l.dic" ] && [ -f "$DOC/$p/copyright" ] || { echo "::warning title=$n::the word list $l ($p) is not there: left out"; continue; }
	mkdir -p "$D/spell/$c" "$D/source"; W=$(mktemp -d); mkdir "$W/$n-$v"
	# (the lists are links to one another in some packages: the files themselves)
	cp -L "$HUN/$l.dic" "$HUN/$l.aff" "$W/$n-$v/"; cp -L "$DOC/$p/copyright" "$W/$n-$v/copyright"
	"$CV" "$W/$n-$v/$l.dic" "$D/spell/$c/$f.bdic" > "$W/log" 2>&1 || { tail -3 "$W/log"; }
	if [ "$(sha256sum "$D/spell/$c/$f.bdic" 2>/dev/null | cut -d' ' -f1)" != "$(row "$a" spell_sha256)" ]; then
		echo "::warning title=$n::the dictionary is not the one its PKGINFO names (a new word list? then a new version and spell_sha256): left out"
		rm -rf "$D" "$W"; continue; fi
	cp "$a/PKGINFO" "$D/PKGINFO"; cp "$W/$n-$v/copyright" "$D/LICENSE.txt"
	# the full texts of the licences its PKGINFO names (LICENSE.txt has the shorter ones whole)
	for x in GPL-2 GPL-3 LGPL-2.1 LGPL-3 MPL-1.1 MPL-2.0 Apache-2.0; do
		case " $(row "$a" license)" in *" $x"[.\ -]*|*" $x") [ -f "$LIC/$x" ] && { mkdir -p "$D/licenses"; cp -L "$LIC/$x" "$D/licenses/$x.txt"; };; esac; done
	tar -C "$W" --sort=name --owner=0 --group=0 --numeric-owner --mtime='2026-01-01 00:00Z' --mode=a+rX,u+w,go-w -cf - "$n-$v" | xz -9e -T1 > "$D/source/$n-$v-src.tar.xz"
	chmod -R a+rX,go-w "$D"; rm -rf "$W"; echo "$n $v: $(stat -c %s "$D/spell/$c/$f.bdic") bytes"
done
