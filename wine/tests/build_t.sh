#!/bin/sh
# wine/build.sh's own test, on a stand-in source package (no Debian mirror and no Wine build needed): the patches pushed in
# series' order and a patch that no longer applies named, the +rudolf version and its changelog lines, the key, the build's
# output with a stand-in dpkg-buildpackage, and (Part 9, item 3) the source package the Library publishes. The real build and its check of win32u are .github/workflows/wine-build.yml's.
# Needs: quilt, dch (devscripts), dpkg-parsechangelog and dpkg-deb (dpkg-dev). Touches only its own temporary folder.
set -u
H=$(cd "$(dirname "$0")/.." && pwd); B="$H/build.sh"
PASS=0; FAIL=0
ok() { if [ "$2" = 1 ]; then PASS=$((PASS+1)); echo "ok $1"; else FAIL=$((FAIL+1)); echo "FAIL $1"; [ -n "${3:-}" ] && printf '   got: %s\n' "$3"; fi; }
for c in quilt dch dpkg-parsechangelog dpkg-deb; do command -v $c >/dev/null 2>&1 || { echo "SKIP: needs $c"; exit 0; }; done
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
export QUILT_PATCHES=debian/patches DEBEMAIL=test@example.invalid DEBFULLNAME=Test

# a stand-in for Debian's Wine as apt-get source leaves it: 3.0 (quilt), Debian's own patch already applied
mksrc() {
	S="$T/$1/wine-10.0~repack"; mkdir -p "$S/debian/source" "$S/debian/patches" "$S/dlls/win32u"
	printf '3.0 (quilt)\n' > "$S/debian/source/format"
	printf 'Source: wine\nMaintainer: Test <test@example.invalid>\n\nPackage: wine64\nArchitecture: any\nDescription: stand-in\n stand-in\n' > "$S/debian/control"
	cat > "$S/debian/changelog" <<'C'
wine (10.0~repack-6) unstable; urgency=medium

  * Stand-in.

 -- Test <test@example.invalid>  Mon, 07 Dec 2026 00:00:00 +0000
C
	printf 'static int a(void) { return 1; }\n\nstatic int width(int avg)\n{\n    return avg;\n}\n\nstatic int c(void) { return 3; }\n' > "$S/dlls/win32u/freetype.c"
	printf -- '--- a/dlls/win32u/freetype.c\n+++ b/dlls/win32u/freetype.c\n@@ -1 +1 @@\n-static int a(void) { return 1; }\n+static int a(void) { return 11; }\n' > "$S/debian/patches/debian.patch"
	echo debian.patch > "$S/debian/patches/series"
	# Debian's upstream tarball beside it, as apt-get source leaves it (the tree without debian/, before Debian's patches)
	(cd "$T/$1" && tar --exclude=debian -cJf 'wine_10.0~repack.orig.tar.xz' 'wine-10.0~repack')
	(cd "$S" && quilt push -a >/dev/null 2>&1)
	echo "$S"
}
P="$T/patches"; mkdir -p "$P"
cat > "$P/0001-width.patch" <<'X'
Subject: the stand-in's first fix
--- a/dlls/win32u/freetype.c
+++ b/dlls/win32u/freetype.c
@@ -3,5 +3,6 @@
 static int width(int avg)
 {
+    if (avg <= 0) avg = 1;
     return avg;
 }
 
X
cat > "$P/0002-c.patch" <<'X'
--- a/dlls/win32u/freetype.c
+++ b/dlls/win32u/freetype.c
@@ -9 +9 @@
-static int c(void) { return 3; }
+static int c(void) { return 33; }
X
printf '# comment\n0001-width.patch\tFirst fix line (a game)\n\n0002-c.patch\tSecond fix line\n' > "$P/series"

echo "- patch"
S=$(mksrc one)
out=$(sh "$B" patch "$S" "$P" 1 2>&1); rc=$?
ok "1 the patches apply (rc 0)" "$([ $rc = 0 ] && echo 1)" "$out"
ok "2 in series' order, after Debian's" "$([ "$(tail -3 "$S/debian/patches/series" | tr '\n' ' ')" = "debian.patch rudolf/0001-width.patch rudolf/0002-c.patch " ] && echo 1)" "$(cat "$S/debian/patches/series")"
ok "3 the patched source" "$(grep -q 'if (avg <= 0)' "$S/dlls/win32u/freetype.c" && grep -q 'return 33' "$S/dlls/win32u/freetype.c" && grep -q 'return 11' "$S/dlls/win32u/freetype.c" && echo 1)"
ok "4 version +rudolf1" "$([ "$(cd "$S" && dpkg-parsechangelog -S Version)" = "10.0~repack-6+rudolf1" ] && echo 1)" "$(cd "$S" && dpkg-parsechangelog -S Version)"
ch=$(cd "$S" && dpkg-parsechangelog -S Changes)
ok "5 changelog lists each fix's line" "$(echo "$ch" | tr '\n' ' ' | grep -q 'First fix line (a game).*Second fix line' && echo 1)" "$ch"
ok "6 distribution trixie" "$([ "$(cd "$S" && dpkg-parsechangelog -S Distribution)" = trixie ] && echo 1)"
out=$(sh "$B" patch "$S" "$P" 1 2>&1); rc=$?
ok "7 a second patch run refused" "$([ $rc != 0 ] && echo "$out" | grep -q "has Rudolf's patches already" && echo 1)" "$out"

ok "D1 dated as Debian's entry, so both architectures' changelogs are the same" "$([ "$(cd "$S" && dpkg-parsechangelog -S Date)" = 'Mon, 07 Dec 2026 00:00:00 +0000' ] && [ "$(grep -c '^ -- ' "$S/debian/changelog")" = 2 ] && grep -q '^ -- .*Rudolf\|^ -- Test' "$S/debian/changelog" && echo 1)" "$(grep '^ -- ' "$S/debian/changelog")"
timeout 2 tail -f /dev/null; SD=$(mksrc dated); sh "$B" patch "$SD" "$P" 1 >/dev/null 2>&1
ok "D2 ...built at another time: the same changelog, byte for byte" "$(cmp -s "$S/debian/changelog" "$SD/debian/changelog" && echo 1)" "$(diff "$S/debian/changelog" "$SD/debian/changelog")"

echo "- a patch that no longer applies"
S2=$(mksrc two)
sed -i 's/return avg;/return avg * 2;/' "$S2/dlls/win32u/freetype.c"
out=$(sh "$B" patch "$S2" "$P" 1 2>&1); rc=$?
ok "8 fails, naming the patch" "$([ $rc != 0 ] && echo "$out" | grep -q '0001-width.patch no longer applies' && echo 1)" "$out"
ok "9 version unchanged" "$([ "$(cd "$S2" && dpkg-parsechangelog -S Version)" = "10.0~repack-6" ] && echo 1)"
S3=$(mksrc three); P2="$T/p2"; cp -r "$P" "$P2"; rm "$P2/0002-c.patch"
out=$(sh "$B" patch "$S3" "$P2" 1 2>&1); rc=$?
ok "10 a series naming a missing file refused" "$([ $rc != 0 ] && echo "$out" | grep -q 'not in' && echo 1)" "$out"
out=$(sh "$B" patch "$S3" "$P" x 2>&1); rc=$?
ok "11 REV not a number refused" "$([ $rc != 0 ] && echo 1)" "$out"

echo "- key"
S4=$(mksrc four)
k1=$(sh "$B" key "$S4" "$P" 1); k2=$(sh "$B" key "$S" "$P" 1)
ok "12 the same before and after patching" "$([ "$k1" = "$k2" ] && echo "$k1" | grep -Eq '^10\.0~repack-6\+rudolf1 [0-9a-f]{12}$' && echo 1)" "$k1 / $k2"
P3="$T/p3"; cp -r "$P" "$P3"; echo ' ' >> "$P3/0002-c.patch"
k3=$(sh "$B" key "$S4" "$P3" 1)
ok "13 a changed patch changes it" "$([ "${k3#* }" != "${k1#* }" ] && echo 1)" "$k3"
k4=$(sh "$B" key "$S4" "$P" 2)
ok "14 REV changes the version" "$([ "${k4% *}" = "10.0~repack-6+rudolf2" ] && echo 1)" "$k4"

echo "- srcpkg (Part 9, item 3: the source the Library publishes)"
S5=$(mksrc five); sh "$B" patch "$S5" "$P" 1 >/dev/null 2>&1
out=$(sh "$B" srcpkg "$S5" "$T/src" 2>&1); rc=$?
ok "24 the source package made (rc 0)" "$([ $rc = 0 ] && echo 1)" "$out"
ok "25 the +rudolf .dsc, Debian's .orig and the .debian.tar.xz" "$([ -f "$T/src/wine_10.0~repack-6+rudolf1.dsc" ] && [ -f "$T/src/wine_10.0~repack.orig.tar.xz" ] && [ -f "$T/src/wine_10.0~repack-6+rudolf1.debian.tar.xz" ] && echo 1)" "$(ls "$T/src")"
ok "26 the .debian.tar.xz holds Rudolf's patches and their series" "$(tar -tJf "$T/src/wine_10.0~repack-6+rudolf1.debian.tar.xz" | grep -q 'debian/patches/rudolf/0001-width.patch' && tar -xOJf "$T/src/wine_10.0~repack-6+rudolf1.debian.tar.xz" debian/patches/series | grep -q 'rudolf/0002-c.patch' && echo 1)"
ok "27 SHA256SUMS checks, and names each file" "$(cd "$T/src" && sha256sum -c SHA256SUMS >/dev/null 2>&1 && [ "$(wc -l < SHA256SUMS)" = 3 ] && echo 1)" "$(cat "$T/src/SHA256SUMS")"
X5="$T/x5"; mkdir -p "$X5"; (cd "$X5" && dpkg-source -x "$T/src/wine_10.0~repack-6+rudolf1.dsc" w >/dev/null 2>&1)
ok "28 it unpacks (dpkg-source -x) to the patched source" "$(grep -q 'if (avg <= 0)' "$X5/w/dlls/win32u/freetype.c" && grep -q 'return 33' "$X5/w/dlls/win32u/freetype.c" && echo 1)"
S6=$(mksrc six)
out=$(sh "$B" srcpkg "$S6" "$T/src6" 2>&1); rc=$?
ok "29 an unpatched source refused" "$([ $rc != 0 ] && echo "$out" | grep -q 'not in' && echo 1)" "$out"

echo "- build (a stand-in dpkg-buildpackage)"
cat > "$T/dpb" <<'X'
#!/bin/sh
# makes ../wine64_VER_amd64.deb and friends, as dpkg-buildpackage would, and records its arguments
echo "$*" > "$DPB_ARGS"
V=$(dpkg-parsechangelog -S Version); V=${DPB_VERSION:-$V}
for p in wine64 libwine; do
	d=$(mktemp -d); mkdir -p "$d/DEBIAN"
	printf 'Package: %s\nVersion: %s\nArchitecture: amd64\nMaintainer: t <t@t>\nDescription: t\n' "$p" "$V" > "$d/DEBIAN/control"
	dpkg-deb --build "$d" "../${p}_${V}_amd64.deb" >/dev/null; rm -rf "$d"
done
echo x > "../wine_${V}_amd64.buildinfo"; echo y > "../wine_${V}_amd64.changes"
X
chmod +x "$T/dpb"
out=$(DPB_ARGS="$T/args" DPKG_BUILDPACKAGE="$T/dpb" sh "$B" build "$S" "$T/out" amd64 2>&1); rc=$?
ok "15 built (rc 0)" "$([ $rc = 0 ] && echo 1)" "$out"
ok "16 amd64 builds -b" "$(grep -q '^-b -uc -us' "$T/args" && echo 1)" "$(cat "$T/args")"
ok "17 the .debs, .buildinfo, .changes in OUT" "$([ "$(ls "$T/out" | grep -c '\.deb$')" = 2 ] && ls "$T/out" | grep -q buildinfo && ls "$T/out" | grep -q changes && echo 1)" "$(ls "$T/out")"
ok "18 SHA256SUMS checks" "$(cd "$T/out" && sha256sum -c SHA256SUMS >/dev/null 2>&1 && [ "$(wc -l < SHA256SUMS)" = 4 ] && echo 1)" "$(cat "$T/out/SHA256SUMS")"
rm -f "$T"/one/*.deb
out=$(DPB_ARGS="$T/args" DPKG_BUILDPACKAGE="$T/dpb" sh "$B" build "$S" "$T/out2" i386 2>&1); rc=$?
ok "19 i386 builds -B" "$([ $rc = 0 ] && grep -q '^-B -uc -us' "$T/args" && echo 1)" "$out"
rm -f "$T"/one/*.deb
out=$(DPB_VERSION=10.0~repack-6 DPB_ARGS="$T/args" DPKG_BUILDPACKAGE="$T/dpb" sh "$B" build "$S" "$T/out3" amd64 2>&1); rc=$?
ok "20 a package without +rudolf refused" "$([ $rc != 0 ] && echo "$out" | grep -q 'not a +rudolf version' && echo 1)" "$out"
out=$(DPB_ARGS="$T/args" DPKG_BUILDPACKAGE="$T/dpb" sh "$B" build "$S4" "$T/out4" amd64 2>&1); rc=$?
ok "21 an unpatched source refused" "$([ $rc != 0 ] && echo "$out" | grep -q 'not in' && echo 1)" "$out"
out=$(DPKG_BUILDPACKAGE=false sh "$B" build "$S" "$T/out5" amd64 2>&1); rc=$?
ok "22 a failed build fails" "$([ $rc != 0 ] && echo "$out" | grep -q "build failed" && echo 1)" "$out"
out=$(sh "$B" build "$S" "$T/out6" arm64 2>&1); rc=$?
ok "23 another architecture refused" "$([ $rc != 0 ] && echo 1)" "$out"

echo "$PASS passed, $FAIL failed"
[ "$FAIL" = 0 ]
