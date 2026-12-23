#!/bin/sh
# The spelling add-ons (RudolfOS docs/plan-1.6.4.md Part 21, item 16): laid out (tools/spellpkg.sh), signed with a throwaway key,
# listed and, with RUDOLFOS=<a RudolfOS checkout> and root, installed by its own rpk and seen by its /usr/lib/rudolf/spell.
# Needs what `tools/spellpkg.sh debs apps` prints, squashfs-tools, python3-cryptography. Touches only its temporary folder.
set -u
H=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d); PASS=0; FAIL=0
trap 'for m in $(grep " $T/" /proc/mounts | cut -d" " -f2); do umount -d "$m" 2>/dev/null; done; rm -rf "$T"' EXIT
ok() { if [ "$2" = 0 ]; then PASS=$((PASS+1)); echo "ok $1"; else FAIL=$((FAIL+1)); echo "FAIL $1"; [ -n "${3:-}" ] && printf '   got: %s\n' "$3"; fi; }
N=$(ls -d "$H"/apps/rudolf-spell-*/ | wc -l); o=$(sh "$H/tools/spellpkg.sh" "$H/apps" "$T/b" 2>&1); ls "$T/b" > "$T/made" 2>/dev/null
[ "$(wc -l < "$T/made")" = "$N" ]; ok "1 all $N languages laid out, each dictionary the one its PKGINFO names" $? "$o"
o=""; for d in "$T"/b/*/spell/*/*.bdic; do [ "$(head -c4 "$d")" = BDic ] || o="$o $d"; done; [ -z "$o" ]; ok "2 each is Chromium's dictionary format" $? "$o"
o=""; for d in "$T"/b/*/; do [ -s "$d/LICENSE.txt" ] && ls "$d"/source/*-src.tar.xz >/dev/null || o="$o $d"; grep -q '^license = .*GPL' "$d/PKGINFO" && [ ! -d "$d/licenses" ] && o="$o $d(licences)"; done; [ -z "$o" ]; ok "3 each has its licence and its word list as source" $? "$o"
mkdir -p "$T/lib/apps"; cp -r "$H/tools" "$T/lib/"; cp -r "$H"/apps/rudolf-spell-* "$T/lib/apps/"; cp "$H/keys.txt" "$T/lib/"
python3 "$T/lib/tools/rpk-tool.py" keygen "$T/k" >/dev/null; pub() { mkdir -p "$1"; SPELL_BUILT=$2 sh "$T/lib/tools/publish.sh" "$T/k/rpk-signing.key" "$1" 1 2>&1; }
o=$(pub "$T/s" "$T/b"); [ "$(grep -c '^P	rudolf-spell-' "$T/s/index.txt")" = "$N" ] && [ "$(python3 -c "import json;print(sum(a['kind']=='addon' and bool(a['source']) for a in json.load(open('$T/s/catalog.json'))['apps']))")" = "$N" ]; ok "4 signed, in the list and the catalog with their sources" $? "$o"
pub "$T/s2" "$T/b" >/dev/null; (cd "$T/s" && sha256sum *.rpk source/*) > "$T/h1"; (cd "$T/s2" && sha256sum *.rpk source/*) | cmp -s - "$T/h1"; ok "5 the same bytes again" $?
rm -r "$T/b/rudolf-spell-de"; o=$(pub "$T/s3" "$T/b"); [ ! -e "$T/s3/rudolf-spell-de.rpk" ] && ! grep -q spell-de "$T/s3/catalog.json" && grep -q spell-fr "$T/s3/catalog.json"; ok "6 one not laid out is left out, the rest published" $? "$o"
if [ -n "${RUDOLFOS:-}" ] && [ "$(id -u)" = 0 ]; then
	gcc -O2 -w -o "$T/rpk" "$RUDOLFOS/iso/sys/rpk.c" -lcrypto || exit 1
	python3 "$T/lib/tools/rpk-tool.py" keygen "$T/sys" >/dev/null
	export RPK_ROOT="$T/root" RPK_MNT="$T/mnt" RPK_DISC="$T/nodisc" RPK_KEYS="$T/sys/rpk-signing.pub" RPK_LIBRARY_KEYS="$T/k/rpk-signing.pub" RPK_SOURCES="$T/nosources" RPK_HEALTH=""
	o=$("$T/rpk" install-file "$T/s/rudolf-spell-de.rpk" 2>&1 && "$T/rpk" install-file "$T/s/rudolf-spell-pt-br.rpk" 2>&1); r=$?
	[ $r = 0 ] && grep -qx 'signed = library' "$T/root/db/rudolf-spell-de.info"; ok "7 RudolfOS's rpk installs them as the Library's" $? "$o"
	S=$RUDOLFOS/iso/sys/root/usr/lib/rudolf/spell
	if [ -f "$S" ]; then
		export SPELL_PKG="$T/mnt" SPELL_MAD="$T/mad" SPELL_OWN="$T/none"; sh "$S" policy; sh "$S" link "$T/p"
		[ "$(cat "$T/mad/rudolf-spell.json")" = '{"SpellcheckLanguage":["de","pt-BR"]}' ] && cmp -s "$T/p/Dictionaries/de-DE-3-1.bdic" "$T/mnt/rudolf-spell-de/spell/de/de-DE-3-1.bdic"; ok "8 its Oracle gets their languages and dictionaries" $? "$(cat "$T/mad/rudolf-spell.json"; ls "$T/p/Dictionaries")"
	else echo "(this RudolfOS has no /usr/lib/rudolf/spell yet: 8 not tried)"; fi
else echo "(RudolfOS's rpk not tried: set RUDOLFOS, as root)"; fi
echo "$PASS passed, $FAIL failed"; [ $FAIL = 0 ]
