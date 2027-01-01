#!/bin/sh
# The Library's rudolf-wine package (RudolfOS docs/plan-1.6.4.md Part 9, item 3): tools/wine-fetch.py picking the build to
# publish, tools/debspkg.py and tools/publish.sh making the signed package of Debian packages from it, catalog.py listing it.
# On stand-ins: small .deb files made here, a stand-in source package, a throwaway key, a stand-in for gh; no network.
# With RUDOLFOS=<a RudolfOS checkout> and root, the package is also installed by RudolfOS's own rpk (sys/rpk.c), as a
# Rudolf OS computer would take it. Needs: python3 (cryptography), dpkg-deb, mksquashfs/unsquashfs, xz. Touches only its
# own temporary folder.
set -u
H=$(cd "$(dirname "$0")/../.." && pwd)
PASS=0; FAIL=0
ok() { if [ "$2" = 1 ]; then PASS=$((PASS+1)); echo "ok $1"; else FAIL=$((FAIL+1)); echo "FAIL $1"; [ -n "${3:-}" ] && printf '   got: %s\n' "$3"; fi; }
for c in dpkg-deb mksquashfs unsquashfs xz python3; do command -v $c >/dev/null 2>&1 || { echo "SKIP: needs $c"; exit 0; }; done
python3 -c 'import cryptography' 2>/dev/null || { echo "SKIP: needs python3-cryptography"; exit 0; }
T=$(mktemp -d); MNT=""
trap '[ -n "$MNT" ] && for m in $(grep " $T/" /proc/mounts | cut -d" " -f2); do umount -d "$m" 2>/dev/null; done; rm -rf "$T"' EXIT
V='10.0~repack-6+rudolf1'
C40=0123456789abcdef0123456789abcdef01234567

# a stand-in Debian package: DIR NAME VERSION ARCH
mkdeb() { d=$(mktemp -d "$T/d.XXXX"); mkdir -p "$d/DEBIAN" "$d/usr/share/doc/$2"
	printf 'Package: %s\nVersion: %s\nArchitecture: %s\nMaintainer: t <t@example.invalid>\nDescription: stand-in\n' "$2" "$3" "$4" > "$d/DEBIAN/control"
	echo "$2 $4" > "$d/usr/share/doc/$2/x-$4"; echo "${SHARED:-the same}" > "$d/usr/share/doc/$2/changelog.Debian"
	[ "$2" != libwine ] || echo 'Multi-Arch: same' >> "$d/DEBIAN/control"
	mkdir -p "$1"; dpkg-deb -Zxz --root-owner-group --build "$d" "$1/${2}_$(echo "$3" | sed 's/^[0-9]*://')_$4.deb" >/dev/null; rm -rf "$d"; }
sums() { (cd "$1" && sha256sum $(ls | grep -v '^SHA256SUMS$' | grep -v '^BUILT-FROM$' | grep -v '^patches$') > SHA256SUMS); }
# a stand-in build, as wine-fetch.py leaves it: B
mkbuild() { B=$1; rm -rf "$B"
	mkdeb "$B/amd64" wine64 "$V" amd64; mkdeb "$B/amd64" libwine "$V" amd64; mkdeb "$B/amd64" wine "$V" all
	mkdeb "$B/amd64" fonts-wine "$V" all; mkdeb "$B/amd64" libwine-dbgsym "$V" amd64
	echo x > "$B/amd64/wine_${V}_amd64.buildinfo"; echo y > "$B/amd64/wine_${V}_amd64.changes"; sums "$B/amd64"
	mkdeb "$B/i386" wine32 "$V" i386; mkdeb "$B/i386" libwine "$V" i386; sums "$B/i386"
	S="$B/source"; mkdir -p "$S/patches"
	printf 'Format: 3.0 (quilt)\nSource: wine\nVersion: %s\n' "$V" > "$S/wine_$V.dsc"
	echo orig > "$S/wine_10.0~repack.orig.tar.xz"; echo deb > "$S/wine_$V.debian.tar.xz"; sums "$S"
	printf -- '--- a/x\n+++ b/x\n' > "$S/patches/0001-win32u-avg.patch"
	printf '# Rudolf OS patches\n0001-win32u-avg.patch\tText in a font whose average width is stored as zero or negative is drawn upright\n' > "$S/patches/series"
	echo "main $C40" > "$S/BUILT-FROM"; }
# the Library, standing in: its tools, rudolf-wine's PKGINFO, a game, its key
L="$T/lib"; mkdir -p "$L/apps/rudolf-test/www" "$L/apps"
cp -r "$H/tools" "$L/tools"; cp -r "$H/apps/rudolf-wine" "$L/apps/"; cp "$H/keys.txt" "$L/keys.txt"
printf 'name = rudolf-test\nversion = 1.0\nkind = webapp\ntitle = Test\nsummary = t\nlicense = MIT\n' > "$L/apps/rudolf-test/PKGINFO"
echo '<p>t' > "$L/apps/rudolf-test/www/index.html"
python3 "$L/tools/rpk-tool.py" keygen "$T/k" >/dev/null
KEY="$T/k/rpk-signing.key"
publish() { rm -rf "$1"; mkdir -p "$1"; DEBS_BUILDS="${2:-}" sh "$L/tools/publish.sh" "$KEY" "$1" 1 2>&1; }

echo "- published from a build"
mkbuild "$T/b/rudolf-wine"
out=$(publish "$T/site" "$T/b"); rc=$?
ok "1 published (rc 0)" "$([ $rc = 0 ] && [ -f "$T/site/rudolf-wine.rpk" ] && echo 1)" "$out"
row=$(grep "^P	rudolf-wine	" "$T/site/index.txt")
ok "2 in the signed list: the build's version, kind debs" "$(echo "$row" | cut -f3,4 | grep -qx "$V	debs" && echo 1)" "$row"
ls=$(unsquashfs -lc "$T/site/rudolf-wine.rpk" 2>/dev/null | sed 's#^squashfs-root/*##' | grep -v '^$' | sort)
ok "3 holds only PKGINFO, debs/*.deb and source/ (what rpk takes)" "$(echo "$ls" | grep -Ev '^(PKGINFO|debs/[^/]+\.deb|source/[^/]+)$' | grep -q . || echo 1)" "$ls"
ok "4 both architectures' packages" "$(echo "$ls" | grep -q "debs/wine32_${V}_i386.deb" && echo "$ls" | grep -q "debs/libwine_${V}_i386.deb" && echo "$ls" | grep -q "debs/libwine_${V}_amd64.deb" && echo "$ls" | grep -q "debs/wine64_${V}_amd64.deb" && echo 1)" "$ls"
ok "5 no debug symbols, no .buildinfo or .changes" "$(echo "$ls" | grep -Eq 'dbgsym|buildinfo|changes' || echo 1)" "$ls"
pi=$(unsquashfs -cat "$T/site/rudolf-wine.rpk" PKGINFO 2>/dev/null)
ok "6 PKGINFO: version and the list from the build" "$(echo "$pi" | grep -qx "version = $V" && echo "$pi" | grep -qx 'debs = fonts-wine libwine wine wine32 wine64' && echo 1)" "$pi"
ok "7 PKGINFO: debian = 13, main = wine wine64 wine32:i386" "$(echo "$pi" | grep -qx 'debian = 13' && echo "$pi" | grep -qx 'main = wine wine64 wine32:i386' && echo 1)" "$pi"
ok "8 the description lists the fixes" "$(echo "$pi" | grep '^description' | grep -q "Rudolf OS's fixes: Text in a font whose average width" && echo 1)" "$pi"
src="$T/site/source/rudolf-wine-$V-src.tar.xz"
ok "9 the full source published beside it" "$([ -f "$src" ] && tar -tJf "$src" | grep -q "rudolf-wine-$V/wine_$V.dsc" && tar -tJf "$src" | grep -q 'orig.tar.xz' && echo 1)" "$(ls "$T/site/source")"
st=$(unsquashfs -cat "$T/site/rudolf-wine.rpk" source/SOURCE.txt 2>/dev/null)
ok "10 the package's source/ names it, with its SHA-256, and holds the patches" "$(echo "$st" | grep -q "$(sha256sum "$src" | cut -d' ' -f1)" && echo "$ls" | grep -qx 'source/0001-win32u-avg.patch' && echo "$ls" | grep -qx 'source/series' && echo 1)" "$st"
cat=$(python3 -c "import json,sys; a=[x for x in json.load(open('$T/site/catalog.json'))['apps'] if x['name']=='rudolf-wine'][0]; print(a['version'], a['kind'], a['source'], a['download']>0)")
ok "11 in the catalog: the build's version, its source" "$([ "$cat" = "$V debs source/rudolf-wine-$V-src.tar.xz True" ] && echo 1)" "$cat"
h1=$(sha256sum "$T/site/rudolf-wine.rpk" "$src" | cut -d' ' -f1 | tr '\n' ' ')
publish "$T/site2" "$T/b" >/dev/null 2>&1
h2=$(sha256sum "$T/site2/rudolf-wine.rpk" "$T/site2/source/rudolf-wine-$V-src.tar.xz" | cut -d' ' -f1 | tr '\n' ' ')
ok "12 reproducible: the same build gives the same bytes" "$([ "$h1" = "$h2" ] && echo 1)" "$h1 / $h2"

echo "- without a build"
out=$(publish "$T/site3"); rc=$?
ok "13 the rest is published, rudolf-wine left out with a warning" "$([ $rc = 0 ] && [ ! -f "$T/site3/rudolf-wine.rpk" ] && ! grep -q 'rudolf-wine' "$T/site3/index.txt" && grep -q '^P	rudolf-test' "$T/site3/index.txt" && echo "$out" | grep -q '::warning title=rudolf-wine::' && echo 1)" "$out"
ok "14 the catalog without it" "$(python3 -c "import json; a=[x['name'] for x in json.load(open('$T/site3/catalog.json'))['apps']]; print(1 if a==['rudolf-test'] else 0)")"

echo "- refused builds (nothing published)"
refused() {   # LABEL WHY: the build in $T/b was changed before
	out=$(publish "$T/s" "$T/b"); rc=$?
	ok "$1" "$([ $rc != 0 ] && [ ! -f "$T/s/index.txt" ] && echo "$out" | grep -q "$2" && echo 1)" "$out"; mkbuild "$T/b/rudolf-wine"; }
mkdeb "$T/b/rudolf-wine/i386" wine32 '10.0~repack-6' i386; rm -f "$T/b/rudolf-wine/i386/wine32_${V}_i386.deb"; sums "$T/b/rudolf-wine/i386"
refused "15 Debian's own build (no +rudolf)" 'is not a +rudolf build'
mkdeb "$T/b/rudolf-wine/i386" wine32 '10.0~repack-7+rudolf1' i386; rm -f "$T/b/rudolf-wine/i386/wine32_${V}_i386.deb"; sums "$T/b/rudolf-wine/i386"
refused "16 two versions in one build" 'one build at a time'
echo changed >> "$T/b/rudolf-wine/amd64/wine_${V}_amd64.changes"
refused "17 a file not matching SHA256SUMS" 'does not match its SHA256SUMS'
mkdeb "$T/b/rudolf-wine/amd64" evil "$V" amd64
refused "18 a .deb SHA256SUMS does not name" 'is not in its SHA256SUMS'
mkdeb "$T/b/rudolf-wine/amd64" wine32 "$V" arm64; sums "$T/b/rudolf-wine/amd64"
refused "19 another architecture" 'is for arm64'
echo "kryptonite $C40" > "$T/b/rudolf-wine/source/BUILT-FROM"
refused "20 patches from a RudolfOS branch other than main" 'not main: not published'
printf 'Format: 3.0 (quilt)\nSource: wine\nVersion: 10.0~repack-5+rudolf1\n' > "$T/b/rudolf-wine/source/wine_$V.dsc"; sums "$T/b/rudolf-wine/source"
refused "21 a source package of another version" 'the source package is 10.0~repack-5+rudolf1'
printf '0001-win32u-avg.patch\tx\n0002-gone.patch\ty\n' > "$T/b/rudolf-wine/source/patches/series"
refused "22 a series naming a patch that is not there" "0002-gone.patch"
ln -s /etc/passwd "$T/b/rudolf-wine/amd64/link.deb"
refused "23 a link in the build" 'is a link'

echo "- many fixes"
for i in $(seq 2 9); do printf -- '--- a/x\n' > "$T/b/rudolf-wine/source/patches/000$i-x.patch"
	printf '000%s-x.patch\tA long line describing fix number %s and the games that showed it, kept as it is\n' $i $i >> "$T/b/rudolf-wine/source/patches/series"; done
out=$(publish "$T/s4" "$T/b"); rc=$?
d=$(unsquashfs -cat "$T/s4/rudolf-wine.rpk" PKGINFO 2>/dev/null | grep '^description')
ok "24 the description stays within what rpk keeps, the rest named by count" "$([ $rc = 0 ] && [ ${#d} -le 413 ] && echo "$d" | grep -q 'more (its source/series lists them)\.$' && echo 1)" "${#d} $d"
mkbuild "$T/b/rudolf-wine"

echo "- a build Debian could not install"
SHARED='another date' mkdeb "$T/b/rudolf-wine/i386" libwine "$V" i386; sums "$T/b/rudolf-wine/i386"
out=$(publish "$T/site4" "$T/b"); rc=$?
ok "P1 a changelog that differs between amd64's and i386's libwine: left out with a warning naming it, the rest published" "$([ $rc = 0 ] && [ ! -f "$T/site4/rudolf-wine.rpk" ] && grep -q '^P	rudolf-test' "$T/site4/index.txt" && ! grep -q 'rudolf-wine' "$T/site4/index.txt" && [ ! -e "$T/site4/source/rudolf-wine-$V-src.tar.xz" ] && echo "$out" | grep -q '::warning title=rudolf-wine::.*libwine: both architectures have .*changelog.Debian' && echo 1)" "$out"
# ...and that dpkg really refuses the two (into a folder of its own; only unpacked)
unp() { R=$(mktemp -d "$T/r.XXXX"); mkdir -p "$R/var/lib/dpkg/updates" "$R/var/lib/dpkg/info"; : > "$R/var/lib/dpkg/status"; dpkg --root="$R" --add-architecture amd64 2>/dev/null; dpkg --root="$R" --add-architecture i386 2>/dev/null; dpkg --root="$R" --force-not-root --force-script-chrootless --unpack "$T/b/rudolf-wine/amd64/libwine_${V}_amd64.deb" "$T/b/rudolf-wine/i386/libwine_${V}_i386.deb" 2>&1; }
out=$(unp); rc=$?; ok "P2 ...which dpkg refuses, as on the owner's Asus" "$([ $rc != 0 ] && echo "$out" | grep -q "trying to overwrite shared" && echo 1)" "$out"
mkbuild "$T/b/rudolf-wine"; out=$(unp); rc=$?; ok "P3 ...and takes when they are the same" "$([ $rc = 0 ] && echo 1)" "$out"

echo "- wine-fetch.py: which build is published"
# a stand-in for gh: the artifacts and runs below; "run download" leaves a file named after the artifact
cat > "$T/gh" <<'G'
#!/bin/sh
case "$1 $2" in
"api repos/o/lib/actions/artifacts?per_page=100&page=1") cat "$GHT/artifacts.json";;
"api repos/o/lib/actions/artifacts"*) echo '{"artifacts":[]}';;
"api repos/o/lib/actions/runs/"*) id=${2##*/}; cat "$GHT/run-$id.json" 2>/dev/null || { echo "no run $id" >&2; exit 1; };;
"run download") echo "$3 $7" >> "$GHT/downloads"; mkdir -p "$9"; echo "$7" > "$9/$7.txt";;
*) echo "unexpected: $*" >&2; exit 1;;
esac
G
chmod +x "$T/gh"; export GHT="$T"
art() { printf '{"name":"rudolf-wine-%s-%s","expired":%s,"created_at":"%s","workflow_run":{"id":%s,"head_branch":"%s","head_repository_id":%s}}' "$1" "$2" "$3" "$4" "$5" "$6" "$7"; }
run() { printf '{"id":%s,"path":"%s","event":"%s","head_branch":"%s","head_repository":{"id":%s}}' "$1" "${5:-.github/workflows/wine-build.yml}" "$2" "$3" "$4" > "$T/run-$1.json"; }
B1='10.0_repack-6+rudolf1-aaaaaaaaaaaa'; B2='10.0_repack-7+rudolf1-bbbbbbbbbbbb'
three() { for a in amd64 i386 source; do art "$1" $a false "$2" "$3" "$4" "$5"; echo ,; done; }
{ echo '{"artifacts":['
  three "$B2" 2026-12-12T00:00:00Z 60 feature 7          # a pull request's (newest)
  three "$B2" 2026-12-11T00:00:00Z 50 main 99            # a fork's branch named main
  art "$B2" amd64 false 2026-12-10T12:00:00Z 40 main 7; echo ,; art "$B2" i386 false 2026-12-10T12:00:00Z 40 main 7; echo ,   # no source
  three "$B2" 2026-12-10T06:00:00Z 35 main 7             # main, but the run was a pull request's
  three "$B2" 2026-12-10T00:00:00Z 30 main 7             # main, by hand: this one
  three "$B1" 2026-12-01T00:00:00Z 20 main 7             # main, scheduled, older
  art "$B1" amd64 true 2026-11-01T00:00:00Z 10 main 7
  echo ']}'; } > "$T/artifacts.json"
run 60 pull_request feature 7; run 50 workflow_dispatch main 99; run 40 workflow_dispatch main 7; run 35 pull_request main 7
run 30 workflow_dispatch main 7; run 20 schedule main 7
fetch() { rm -rf "$T/f" "$T/downloads"; GH="$T/gh" GITHUB_REPOSITORY=o/lib GITHUB_REPOSITORY_ID=7 python3 "$H/tools/wine-fetch.py" "$T/f" 2>&1; }
out=$(fetch); rc=$?
ok "25 the newest complete build of a run on main started by hand or the schedule" "$([ $rc = 0 ] && echo "$out" | grep -q "run 30: rudolf-wine $B2" && echo 1)" "$out"
ok "26 its three artifacts, each in its folder" "$([ -f "$T/f/amd64/rudolf-wine-$B2-amd64.txt" ] && [ -f "$T/f/i386/rudolf-wine-$B2-i386.txt" ] && [ -f "$T/f/source/rudolf-wine-$B2-source.txt" ] && [ "$(wc -l < "$T/downloads")" = 3 ] && ! grep -qv '^30 ' "$T/downloads" && echo 1)" "$(cat "$T/downloads" 2>/dev/null)"
run 30 workflow_dispatch main 7 .github/workflows/other.yml
out=$(fetch); rc=$?
ok "27 a run of another workflow is passed over (the older scheduled build)" "$([ $rc = 0 ] && echo "$out" | grep -q "run 20: rudolf-wine $B1" && echo 1)" "$out"
run 20 pull_request main 7
out=$(fetch); rc=$?
ok "28 none left: exit 3, nothing downloaded" "$([ $rc = 3 ] && [ ! -e "$T/downloads" ] && echo 1)" "$rc $out"

if [ -n "${RUDOLFOS:-}" ] && [ "$(id -u)" = 0 ] && [ -f "$RUDOLFOS/iso/sys/rpk.c" ]; then
	echo "- RudolfOS's own rpk installs it"
	gcc -O2 -o "$T/rpk" "$RUDOLFOS/iso/sys/rpk.c" -lcrypto || exit 1
	python3 "$L/tools/rpk-tool.py" keygen "$T/sys" >/dev/null
	printf '#!/bin/sh\necho "hook $*" >> %s/hook\n' "$T" > "$T/hook.sh"; chmod +x "$T/hook.sh"; MNT=1
	out=$(RPK_ROOT="$T/root" RPK_MNT="$T/mnt" RPK_DISC="$T/nodisc" RPK_KEYS="$T/sys/rpk-signing.pub" RPK_LIBRARY_KEYS="$T/k/rpk-signing.pub" \
		RPK_SOURCES="$T/nosources" RPK_HEALTH="" RPK_DEBIAN="$T/hook.sh" "$T/rpk" install-file "$T/site/rudolf-wine.rpk" 2>&1); rc=$?
	ok "29 installed as the Library's, kind debs" "$([ $rc = 0 ] && grep -qx 'signed = library' "$T/root/db/rudolf-wine.info" && grep -qx 'kind = debs' "$T/root/db/rudolf-wine.info" && echo 1)" "$rc $out"
	ok "30 its packages there, and handed to Debian (rudolf-debian debs)" "$([ -f "$T/mnt/rudolf-wine/debs/wine32_${V}_i386.deb" ] && grep -qx 'hook debs' "$T/hook" && echo 1)" "$(ls "$T/mnt/rudolf-wine/debs" 2>&1)"
else
	echo "(RudolfOS's rpk not tried: set RUDOLFOS to a RudolfOS checkout, as root)"
fi

echo "$PASS passed, $FAIL failed"
[ "$FAIL" = 0 ]
