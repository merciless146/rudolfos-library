#!/bin/sh
# The Library's "DVD playback (libdvdcss)" (rudolf-dvdcss, kind dvdcss; RudolfOS docs/plan-1.6.4.md Part 18, item 6) laid out
# for rpk-tool.py build. It holds no libdvdcss and no CSS code: only
#   PKGINFO      apps/rudolf-dvdcss/PKGINFO (the libdvdcss version to fetch, the SHA-256 VideoLAN publishes for it, glibc, arch)
#   config.h     apps/rudolf-dvdcss/config.h (in place of libdvdcss's configure script)
#   tcc/         TinyCC's bundle, made here by RudolfOS's own iso/systools/tccbundle.sh from TinyCC's source at the commit it
#                pins, with this machine's glibc and Linux headers (the Library is built on the machine Rudolf OS's base is
#                built on: Ubuntu 24.04), so the headers match the image's libraries
#   source/      TinyCC's source at that commit, and the two files that made the bundle (TinyCC is LGPL-2.1-or-later)
#   tools/dvdcsspkg.sh APP_DIR RUDOLFOS_SYSTOOLS OUT
# publish.yml runs it before the Library's key is written; publish.sh then signs OUT and publishes TinyCC's source beside it
# (source/rudolf-dvdcss-VERSION-src.tar.xz), as the Library does for every compiled program.
# Needs git, gcc, make, xz and the network (TinyCC's source from GitHub). GPL-2.0-or-later.
set -e
A=$1; SYS=$2; OUT=$3
[ -f "$A/PKGINFO" ] && [ -f "$A/config.h" ] && [ -f "$SYS/tccbundle.sh" ] && [ -f "$SYS/tccbundle.headers" ] || {
	echo "usage: dvdcsspkg.sh APP_DIR RUDOLFOS_SYSTOOLS OUT"; exit 2; }
field() { sed -n "s/^$1 *= *//p" "$A/PKGINFO"; }
V=$(field version); PIN=$(field dvdcss_sha256); GL=$(field glibc); AR=$(field arch)
case "$PIN" in *[!0-9a-f]*|'') echo "dvdcsspkg: the pin is not a SHA-256"; exit 1;; esac
[ "${#PIN}" = 64 ] && [ "$PIN" != "$(printf '%064d' 0)" ] || { echo "dvdcsspkg: the pin is not VideoLAN's SHA-256 yet (dvdcss/check.sh tells it)"; exit 1; }
[ "$AR" = "$(uname -m)" ] || { echo "dvdcsspkg: the package says arch = $AR, this machine is $(uname -m)"; exit 1; }
TCC_COMMIT=$(sed -n 's/^TCC_COMMIT=\([0-9a-f]\{40\}\).*/\1/p' "$SYS/tccbundle.sh")
[ -n "$TCC_COMMIT" ] || { echo "dvdcsspkg: tccbundle.sh pins no TinyCC commit"; exit 1; }
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
git clone -q https://github.com/TinyCC/tinycc "$W/tinycc"; git -C "$W/tinycc" checkout -q "$TCC_COMMIT"
rm -rf "$OUT"; mkdir -p "$OUT/source"
cp "$A/PKGINFO" "$A/config.h" "$OUT/"
sh "$SYS/tccbundle.sh" "$OUT/tcc" "$W/tinycc" > "$W/log" || { cat "$W/log"; echo "dvdcsspkg: TinyCC's bundle could not be made"; exit 1; }
cat "$W/log"
G=$(sed -n 's/^glibc //p' "$W/log")
[ "$G" = "$GL" ] || { echo "dvdcsspkg: the bundle's headers are glibc $G's, the package says glibc = $GL"; exit 1; }
# TinyCC's source and how the bundle was made (reproducible: git archive of the pinned commit, its own time)
S=tinycc-$(echo "$TCC_COMMIT" | cut -c1-7)
git -C "$W/tinycc" archive --format=tar --prefix="$S/" "$TCC_COMMIT" | xz -9 > "$OUT/source/$S-src.tar.xz"
cp "$SYS/tccbundle.sh" "$SYS/tccbundle.headers" "$OUT/source/"
find "$OUT" -type d -exec chmod 755 {} +; find "$OUT" -type f -exec chmod 644 {} +; chmod 755 "$OUT/tcc/tcc"
echo "rudolf-dvdcss $V: libdvdcss $(field dvdcss) (pinned), TinyCC $S, glibc $G, $(du -sk "$OUT" | cut -f1) KB"
