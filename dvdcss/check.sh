#!/bin/sh
# dvdcss/check.sh RUDOLFOS - the Library's "DVD playback (libdvdcss)" (apps/rudolf-dvdcss) checked against VideoLAN's own release
# of the libdvdcss version it pins (RudolfOS docs/plan-1.6.4.md Part 18, item 6: "VideoLAN's current release builds with the
# bundle and passes the same byte-for-byte comparison with GCC. Only the CI job downloads it, and nothing from it is kept or
# published"). RUDOLFOS: a RudolfOS checkout (iso/sys, iso/systools, iso/pkgtools).
#   1. the pin is the SHA-256 in VideoLAN's own checksum file (download.videolan.org, never a mirror); a newer release is warned of
#   2. the package, as publish.sh makes it (tools/dvdcsspkg.sh; a throwaway key): only PKGINFO, config.h, tcc/, source/; no
#      libdvdcss in it
#   3. installed by RudolfOS's own rpk (an administrator's --dvdcss), which runs rudolf-dvdcss build: VideoLAN's release fetched
#      from download.videolan.org, refused unless the pin, and built by the package's TinyCC CONFINED, as on a Rudolf OS
#      computer (its own user, no network, Landlock: the bundle and its folder, not /usr/include); status; confine-test
#   4. config.h against the one VideoLAN's configure writes, for every macro libdvdcss's sources use
#   5. css.c's own routines (the key ciphers, the title-key recovery, the disc-key search, the unscrambling) built by TinyCC
#      (the bundle) and by GCC -O2 from the same sources: the same bytes for the same random inputs (dvdcss/compare.c)
#   6. the library rudolf-dvdcss built and GCC's own build read a made-up image through libdvdcss's public calls (title key
#      looked for, every block decrypted) to the same bytes
#   7. rpk remove: the built library gone
# Everything (the download, the unpacked source, both builds, the package) is in one temporary folder, removed at the end;
# nothing is uploaded. Needs sudo (rpk mounts and users), gcc, make, curl, wget, bzip2, mksquashfs/unsquashfs, python3 with
# cryptography, libssl's headers, git and the network. GPL-2.0-or-later.
set -u
R=${1:?usage: check.sh RUDOLFOS}; R=$(cd "$R" && pwd)
H=$(cd "$(dirname "$0")/.." && pwd); A=$H/apps/rudolf-dvdcss
U=https://download.videolan.org/pub/videolan/libdvdcss
T=$(mktemp -d /var/tmp/dvdcss-check.XXXXXX); chmod 755 "$T"
cleanup() { for m in $(grep " $T/" /proc/mounts | cut -d" " -f2); do sudo umount -d "$m" 2>/dev/null; done; sudo rm -rf "$T"; }
trap cleanup EXIT
N=0; F=0
ok() { N=$((N+1)); if [ "$2" = 1 ]; then echo "PASS $1"; else F=$((F+1)); echo "FAIL $1"; [ -n "${3:-}" ] && printf '   %s\n' "$(echo "$3" | head -c 2000)"; fi; }
yes_if() { if eval "$1"; then echo 1; else echo 0; fi; }
field() { sed -n "s/^$1 *= *//p" "$A/PKGINFO"; }
V=$(field dvdcss); PIN=$(field dvdcss_sha256); PV=$(field version)
AR=$(field dvdcss_archive); AR=${AR:-tar.bz2}
SL=$(field dvdcss_sources); SL=${SL:-libdvdcss.c device.c css.c ioctl.c error.c}   # (1.4.3's five when the package names none)
echo "rudolf-dvdcss $PV: libdvdcss $V, pinned $PIN"

# ---------------------------------------------------------------- 1. VideoLAN's own checksum file
curl -fsS --proto '=https' --max-time 60 "$U/$V/libdvdcss-$V.$AR.sha256" -o "$T/vl.sha256" 2>"$T/e"
PUB=$(grep "libdvdcss-$V.$AR" "$T/vl.sha256" 2>/dev/null | grep -o '^[0-9a-f]\{64\}' | head -1)
{ echo "VideoLAN's $U/$V/ holds: $(curl -fsS --max-time 60 "$U/$V/" | grep -o 'href="[^"?/]*"' | cut -d'"' -f2 | tr '\n' ' ')"; cat "$T/e"; }
ok "1. the pin is the SHA-256 in VideoLAN's own checksum file ($U/$V/libdvdcss-$V.$AR.sha256)" "$(yes_if "[ -n '$PUB' ] && [ '$PUB' = '$PIN' ]")" \
	"VideoLAN publishes: ${PUB:-nothing}; the package pins: $PIN"
NEW=$(curl -fsS --max-time 60 "$U/" | grep -o 'href="[0-9]\{1,3\}\.[0-9]\{1,3\}\.[0-9]\{1,3\}/"' | grep -o '[0-9][0-9.]*[0-9]' | sort -V | tail -1)
echo "VideoLAN's newest libdvdcss: ${NEW:-?}"
[ -z "$NEW" ] || [ "$NEW" = "$V" ] || echo "::warning title=rudolf-dvdcss::VideoLAN's newest libdvdcss is $NEW; the package pins $V: a new package version with a new pin (its SHA-256 from $U/$NEW/)"
# what a newer release needs from rudolf-dvdcss and the package (its archive, its files, the macros its build sets and its sources
# test): names only, read from VideoLAN's own release (checked against its own .sha256) in the temporary folder; no source printed
survey() {
	for X in tar.xz tar.bz2; do
		curl -fsS --proto '=https' --max-time 60 "$U/$1/libdvdcss-$1.$X.sha256" -o "$T/n.sha256" 2>/dev/null || continue
		NP=$(grep -o '^[0-9a-f]\{64\}' "$T/n.sha256" | head -1)
		curl -fsS --proto '=https' --max-time 300 "$U/$1/libdvdcss-$1.$X" -o "$T/n.$X" || continue
		[ "$(sha256sum "$T/n.$X" | cut -d' ' -f1)" = "$NP" ] || { echo "   (libdvdcss-$1.$X is not VideoLAN's published SHA-256)"; continue; }
		mkdir -p "$T/n"; tar -xf "$T/n.$X" -C "$T/n"; D=$T/n/libdvdcss-$1
		echo "survey of libdvdcss $1: libdvdcss-$1.$X, SHA-256 $NP"
		echo "   files: $(cd "$D" && find . -type f | sort | tr '\n' ' ')"
		[ -f "$D/meson.build" ] && echo "   meson.build sets: $(grep -oE "(set|set10|set_quoted)\('[A-Za-z_0-9]+'" "$D/meson.build" "$D"/*/meson.build 2>/dev/null | grep -oE "'[A-Za-z_0-9]+'" | tr -d "'" | sort -u | tr '\n' ' ')"
		[ -f "$D/meson.build" ] && echo "   meson.build's sources: $(grep -hoE "'[A-Za-z_0-9/.-]+\.(c|h|in)'" "$D/meson.build" "$D"/*/meson.build 2>/dev/null | tr -d "'" | sort -u | tr '\n' ' ')"
		[ -f "$D/meson.build" ] && echo "   meson.build's dependencies: $(grep -hoE "dependency\('[^']+'|find_library\('[^']+'|cc\.find_library\('[^']+'" "$D/meson.build" "$D"/*/meson.build 2>/dev/null | sort -u | tr '\n' ' ')"
		echo "   macros the sources test: $(cat "$D"/src/*.c "$D"/src/*.h "$D"/src/*/*.h 2>/dev/null | grep -E '^\s*#\s*(if|ifdef|ifndef|elif)' | grep -oE '\b(HAVE_[A-Z0-9_]+|[A-Z_]*_IN_[A-Z_]+|O_BINARY|SUPPORT_[A-Z_]+|WIN32|_WIN32|__linux__|__APPLE__)\b' | sort -u | tr '\n' ' ')"
		echo "   includes: $(cat "$D"/src/*.c "$D"/src/*.h 2>/dev/null | grep -oE '^\s*#\s*include\s*[<"][^>"]+[>"]' | sed 's/.*include *//' | sort -u | tr '\n' ' ')"
		echo "   generated from .in: $(cd "$D" && find . -name '*.in' | tr '\n' ' ')"
		# meson's own setup on this machine: the config.h it writes, version.h, what the library links, the headers each source reads
		if [ -f "$D/meson.build" ] && command -v meson >/dev/null && meson setup "$T/nb" "$D" >"$T/nb.log" 2>&1; then
			echo "   meson's config.h: $(grep -E '^#\s*(define|undef)' "$T/nb/config.h" | tr '\n' ';')"
			echo "   meson's version.h: $(find "$T/nb" -name version.h -exec grep -hE '^#\s*define' {} + | tr '\n' ';')"
			echo "   the library's link: $(grep -oE 'LINK_ARGS = .*' "$T/nb/build.ninja" | head -2 | tr '\n' ';')"
			for c in "$D"/src/*.c; do
				h=$(gcc -fsyntax-only -H -I"$T/nb" -I"$T/nb/src" -I"$T/nb/src/dvdcss" -I"$D/src" -DHAVE_CONFIG_H "$c" 2>&1 >/dev/null | grep -E '^\.+ /usr/' | sed 's/^\.* //' | grep -oE 'include/.*' | sed 's,^include/,,; s,^x86_64-linux-gnu/,,' | sort -u | tr '\n' ' ')
				echo "   $(basename "$c") reads: $h"
			done
		else echo "   (meson setup: $(tail -3 "$T/nb.log" 2>/dev/null | tr '\n' ' '))"; fi
		rm -rf "$T/nb"
		rm -rf "$T/n" "$T/n.$X"; return 0
	done
	echo "   (no release of libdvdcss $1 with a checksum file could be read)"
}
[ -z "$NEW" ] || [ "$NEW" = "$V" ] || survey "$NEW"
[ -n "$PUB" ] && [ "$PUB" = "$PIN" ] || { echo "$((N-F))/$N passed (nothing else checked: the pin must be VideoLAN's first)"; exit 1; }

# ---------------------------------------------------------------- 2. the package
python3 "$H/tools/rpk-tool.py" keygen "$T/sys" >/dev/null; python3 "$H/tools/rpk-tool.py" keygen "$T/lib" >/dev/null
sh "$H/tools/dvdcsspkg.sh" "$A" "$R/iso/systools" "$T/p" >"$T/pkg.log" 2>&1; rc=$?
python3 "$H/tools/rpk-tool.py" build "$T/p" "$T/rudolf-dvdcss.rpk" --key "$T/lib/rpk-signing.key" >>"$T/pkg.log" 2>&1 || rc=1
L1=$(cd "$T/p" && find . -mindepth 1 -maxdepth 1 | sort | tr '\n' ' '); L2=$(cd "$T/p/source" && ls | tr '\n' ' ')
ok "2a. the package made and signed (tools/dvdcsspkg.sh, rpk-tool.py)" "$(yes_if "[ $rc = 0 ] && [ -s '$T/rudolf-dvdcss.rpk' ]")" "$(tail -20 "$T/pkg.log")"
ok "2b. ...holding only PKGINFO, config.h, tcc/ and source/ (TinyCC's source and how its bundle was made)" \
	"$(yes_if "[ '$L1' = './PKGINFO ./config.h ./source ./tcc ' ] && echo '$L2' | grep -Eq '^tccbundle.headers tccbundle.sh tinycc-[0-9a-f]{7}-src.tar.xz $'")" "$L1 | $L2"
ok "2c. ...and nothing of libdvdcss (none of its routines or files)" \
	"$(yes_if "! grep -rlE 'dvdcss_unscramble|DecryptTitleKey|CrackDiscKey|CSSAuthDrive|libdvdcss\\.c' --exclude=PKGINFO '$T/p' >/dev/null && ! grep -v '^dvdcss_sources = ' '$T/p/PKGINFO' | grep -qE 'dvdcss_unscramble|DecryptTitleKey|CrackDiscKey|CSSAuthDrive|libdvdcss\\.c' && ! find '$T/p' -name '*dvdcss*' | grep -q .")" "$(grep -rlE 'dvdcss_unscramble|DecryptTitleKey|CrackDiscKey|CSSAuthDrive|libdvdcss\.c' "$T/p")"

# ---------------------------------------------------------------- 3. built on a stand-in Rudolf OS by its own rpk and rudolf-dvdcss
gcc -O2 -o "$T/rpk" "$R/iso/sys/rpk.c" -lcrypto 2>"$T/cc" && gcc -O2 -Wall -DRR_TEST -o "$T/dvdcss-t" "$R/iso/sys/rudolf-dvdcss.c" -lcrypto 2>>"$T/cc"
ok "3a. RudolfOS's rpk and rudolf-dvdcss built" "$(yes_if "[ -x '$T/rpk' ] && [ -x '$T/dvdcss-t' ]")" "$(cat "$T/cc")"
BU=64954; RG=64953; L=$T/lib-out; : > "$T/sources"
E="RPK_ROOT=$T/root RPK_MNT=$T/mnt RPK_DISC=$T/nodisc RPK_KEYS=$T/sys/rpk-signing.pub RPK_LIBRARY_KEYS=$T/lib/rpk-signing.pub RPK_SOURCES=$T/sources RPK_HEALTH=
	RPK_DVDCSS=$T/dvdcss-t RUDOLF_DVDCSS_DIR=$L RUDOLF_DVDCSS_BUILD=$T/build RUDOLF_DVDCSS_RPK=$T/rpk RUDOLF_DVDCSS_UIDS=$BU:$RG
	RUDOLF_DVDCSS_WGET=$(command -v wget) RUDOLF_DVDCSS_TAR=/bin/tar"
o=$(sudo env $E "$T/rpk" install-file "$T/rudolf-dvdcss.rpk" 2>&1); r=$?
ok "3b. without an administrator (--dvdcss) it is refused" "$(yes_if "[ $r != 0 ] && echo \"\$o\" | grep -q 'an administrator installs it'")" "$o"
o=$(sudo env $E "$T/rpk" install-file --dvdcss "$T/rudolf-dvdcss.rpk" 2>&1); r=$?
echo "$o" | sed 's/^/   | /'
ok "3c. with one: VideoLAN's libdvdcss $V fetched from download.videolan.org, its SHA-256 the pinned one, built by TinyCC confined" \
	"$(yes_if "[ $r = 0 ] && echo \"\$o\" | grep -q 'SHA-256 is the one VideoLAN published' && echo \"\$o\" | grep -q 'Built libdvdcss $V here'")" "$o"
ok "3d. ...a shared library named libdvdcss.so.2 with libdvdcss's calls, root's and the reader's group's (0440), its SHA-256 beside it" \
	"$(yes_if "sudo readelf -d $L/libdvdcss.so.2 | grep -q 'SONAME.*libdvdcss.so.2' && sudo nm -D $L/libdvdcss.so.2 | grep -q ' T dvdcss_read$' && [ \"\$(sudo stat -c '%u:%g %a' $L/libdvdcss.so.2)\" = '0:$RG 440' ] && [ \"\$(sudo cat $L/libdvdcss.so.2.sha256)\" = \"\$(sudo sha256sum $L/libdvdcss.so.2 | cut -d' ' -f1)\" ]")" "$(sudo ls -la "$L" 2>&1)"
sudo env $E "$T/dvdcss-t" status > "$T/st.json" 2>&1
ok "3e. status: installed, libdvdcss $V, package $PV" "$(python3 -c "import json,sys; d=json.load(open(sys.argv[1])); print(1 if d['installed'] and d['version']==sys.argv[2] and d['package']==sys.argv[3] and d['last']=='ok' else 0)" "$T/st.json" "$V" "$PV" 2>/dev/null || echo 0)" "$(cat "$T/st.json")"
sudo env $E "$T/dvdcss-t" confine-test > "$T/ct" 2>&1; rc=$?
ok "3f. the build's confinement on this machine: everything outside its folder refused" "$(yes_if "[ $rc = 0 ] && ! grep -q ALLOWED '$T/ct' && grep -qx confined '$T/ct'")" "$(cat "$T/ct")"
ok "3g. nothing of the build left (the download, the source, the work folder)" "$(yes_if "[ ! -e '$T/build/work' ] && [ ! -e '$T/build/dl' ] && [ ! -e '$T/build/pkg' ]")" "$(sudo ls -la "$T/build" 2>&1)"
sudo cat "$L/libdvdcss.so.2" > "$T/tcc-lib.so" 2>/dev/null

# ---------------------------------------------------------------- the same release for the comparisons, checked again
curl -fsS --proto '=https' --max-time 300 "$U/$V/libdvdcss-$V.$AR" -o "$T/v.$AR"
GOT=$(sha256sum "$T/v.$AR" 2>/dev/null | cut -d' ' -f1)
[ "$GOT" = "$PIN" ] || { ok "4. VideoLAN's release fetched again for the comparisons" 0 "its SHA-256 is $GOT"; echo "$((N-F))/$N passed"; exit 1; }
mkdir -p "$T/v" "$T/vc" "$T/gen"; tar -xf "$T/v.$AR" -C "$T/v"; tar -xf "$T/v.$AR" -C "$T/vc"
S=$T/v/libdvdcss-$V/src
# version.h as rudolf-dvdcss writes it
MA=${V%%.*}; MI=${V#*.}; MI=${MI%%.*}; MC=${V##*.}
printf '#ifndef DVDCSS_VERSION_H_\n#define DVDCSS_VERSION_H_\n#define DVDCSS_VERSION_CODE(major, minor, micro) (((major) * 10000) + ((minor) * 100) + ((micro) * 1))\n#define DVDCSS_VERSION_MAJOR %d\n#define DVDCSS_VERSION_MINOR %d\n#define DVDCSS_VERSION_MICRO %d\n#define DVDCSS_VERSION_STRING "%d.%d.%d"\n#define DVDCSS_VERSION DVDCSS_VERSION_CODE(DVDCSS_VERSION_MAJOR, DVDCSS_VERSION_MINOR, DVDCSS_VERSION_MICRO)\n#endif\n' \
	$MA $MI $MC $MA $MI $MC > "$T/gen/version.h"
mkdir -p "$T/gen/dvdcss"; cp "$T/gen/version.h" "$T/gen/dvdcss/version.h"   # (1.6.0's dvdcss.h reads dvdcss/version.h)

# ---------------------------------------------------------------- 4. config.h against VideoLAN's configure
# (meson from 1.6.0: its own setup's config.h; configure before)
if [ -f "$T/vc/libdvdcss-$V/meson.build" ]; then meson setup "$T/vc/b" "$T/vc/libdvdcss-$V" >"$T/conf.log" 2>&1; VCFG=$T/vc/b/config.h
else (cd "$T/vc/libdvdcss-$V" && ./configure --disable-doc >"$T/conf.log" 2>&1 || ./configure >"$T/conf.log" 2>&1); VCFG=$T/vc/libdvdcss-$V/config.h; fi
o=$(python3 - "$A/config.h" "$VCFG" "$S" <<'P'
import re, sys, os
def defs(p):
    d = {}
    for l in open(p, errors='replace'):
        m = re.match(r'\s*#\s*define\s+([A-Za-z_]\w*)(?:\s+(.*?))?\s*$', l)
        if m: d[m.group(1)] = (m.group(2) or '').strip()
    return d
ours, theirs = defs(sys.argv[1]), defs(sys.argv[2])
used, tested = set(), set()
for r, _, fs in os.walk(sys.argv[3]):
    for f in fs:
        if not f.endswith(('.c', '.h')): continue
        for l in open(os.path.join(r, f), errors='replace'):
            ids = set(re.findall(r'[A-Za-z_]\w*', l)); used |= ids
            if re.match(r'\s*#\s*(if|ifdef|ifndef|elif)\b', l): tested |= ids
bad = []
for n in sorted(set(theirs) & used):
    if n not in ours: bad.append(f'{n}: configure defines it ({theirs[n]}), the package does not')
    elif not theirs[n].startswith('"') and ours[n] != theirs[n]: bad.append(f'{n}: configure {theirs[n]}, the package {ours[n]}')
for n in sorted(set(ours) & tested):
    if n not in theirs: bad.append(f'{n}: the package defines it, configure does not')
print('\n'.join(bad) if bad else 'same')
P
)
ok "4. config.h: every macro libdvdcss's sources use is as VideoLAN's own build (meson or configure) sets it on this machine" "$([ "$o" = same ] && echo 1 || echo 0)" "$o $(tail -5 "$T/conf.log")"

# ---------------------------------------------------------------- 5. the routines, TinyCC against GCC -O2
B=$T/p/tcc; CF="-I$A -I$T/gen -I$S -DHAVE_CONFIG_H -DRUDOLF_DVDCSS_VERSION=\"$V\""
cp "$H/dvdcss/compare.c" "$T/compare.c"
gcc -O2 -o "$T/driver" "$H/dvdcss/driver.c" -ldl 2>"$T/cc5"
OTHER=$(for f in $SL; do [ "$f" = css.c ] || printf '%s ' "$S/$f"; done)   # (compare.c includes css.c itself)
"$B/tcc" -B"$B" -shared $CF -o "$T/cmp-tcc.so" "$T/compare.c" $OTHER 2>>"$T/cc5"
gcc -O2 -fPIC -shared -w $CF -o "$T/cmp-gcc.so" "$T/compare.c" $OTHER 2>>"$T/cc5"
ok "5a. css.c's routines built by TinyCC (the package's bundle) and by GCC -O2" "$(yes_if "[ -s '$T/cmp-tcc.so' ] && [ -s '$T/cmp-gcc.so' ] && [ -x '$T/driver' ]")" "$(grep -E 'error|warning: implicit' "$T/cc5" | grep -v '|' | head -20)"
t0=$(date +%s); timeout 900 "$T/driver" "$T/cmp-tcc.so" compare 20000 2 > "$T/o1"; t1=$(date +%s)
timeout 900 "$T/driver" "$T/cmp-gcc.so" compare 20000 2 > "$T/o2"; t2=$(date +%s)
H1=$(sha256sum < "$T/o1" | cut -d' ' -f1); H2=$(sha256sum < "$T/o2" | cut -d' ' -f1); SZ=$(wc -c < "$T/o2"); rm -f "$T/o1" "$T/o2"
echo "   TinyCC $((t1-t0)) s, GCC $((t2-t1)) s, $SZ bytes each"
ok "5b. the same bytes over 20,000 random inputs (key ciphers, title keys, unscrambled sectors, the title-key recovery) and two disc-key searches" \
	"$(yes_if "[ '$H1' = '$H2' ] && [ ${SZ:-0} -gt 40000000 ]")" "TinyCC $H1, GCC $H2, $SZ bytes"

# ---------------------------------------------------------------- 6. the built library against GCC's build of the release
gcc -O2 -fPIC -shared -w $CF -Wl,-soname,libdvdcss.so.2 -o "$T/gcc-lib.so" $(for f in $SL; do printf '%s ' "$S/$f"; done) 2>"$T/cc6"
python3 - "$T/img" <<'P'
import random, sys
r = random.Random(1648); b = bytearray(r.getrandbits(8) for _ in range(512 * 2048))
for i in range(0, 512, 4):   # every fourth block an MPEG pack marked scrambled, the rest left as random
    o = i * 2048; b[o:o + 4] = b'\x00\x00\x01\xba'; b[o + 0x14] |= 0x30
open(sys.argv[1], 'wb').write(b)
P
R1=$(DVDCSS_CACHE=off DVDCSS_VERBOSE=0 timeout 600 "$T/driver" "$T/tcc-lib.so" read "$T/img" 2>"$T/e1" | sha256sum | cut -d' ' -f1)
R2=$(DVDCSS_CACHE=off DVDCSS_VERBOSE=0 timeout 600 "$T/driver" "$T/gcc-lib.so" read "$T/img" 2>"$T/e2" | sha256sum | cut -d' ' -f1)
R3=$(DVDCSS_CACHE=off DVDCSS_VERBOSE=0 timeout 600 "$T/driver" "$T/gcc-lib.so" read "$T/img" 2>/dev/null | tail -1)
ok "6. the library rudolf-dvdcss built and GCC's read a made-up image (title key looked for, every block decrypted) to the same bytes" \
	"$(yes_if "[ -s '$T/tcc-lib.so' ] && [ '$R1' = '$R2' ] && echo '$R3' | grep -Eq '^read 5[01][0-9] blocks, last 0'")" "TinyCC $R1, GCC $R2; $R3; $(grep -E 'error' "$T/cc6" | grep -v '|' | head -10) $(head -5 "$T/e1" "$T/e2")"

# ---------------------------------------------------------------- 7. removal
o=$(sudo env $E "$T/rpk" remove rudolf-dvdcss 2>&1)
ok "7. rpk remove: the built library and the build's folders gone" "$(yes_if "[ ! -e '$L' ] && [ ! -e '$T/build' ]")" "$o"

echo "$((N-F))/$N passed (the download, the source and both builds are removed now; nothing was uploaded)"
[ $F = 0 ]
