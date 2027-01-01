#!/usr/bin/env python3
"""Lay out a Library package of Debian packages (rpk kind "debs"; RudolfOS docs/plan-1.6.4.md Part 9, item 3) from a build.
GPL-2.0-or-later.

  debspkg.py APPDIR BUILD PKGDIR SITE

APPDIR  apps/NAME: its PKGINFO is the template. "version = from-build" and "debs = from-build" are filled from the build;
        "main" keeps only the names the build has; the description gets the fixes' lines (the patches' series).
BUILD   the build, as tools/wine-fetch.py leaves it: amd64/ and i386/ (the .debs with their SHA256SUMS), source/ (the
        source package with its SHA256SUMS, patches/ with series, BUILT-FROM "REF COMMIT").
PKGDIR  where the package's files are laid out for rpk-tool.py build: PKGINFO, debs/*.deb, source/ (Rudolf's patches,
        their series, BUILT-FROM, SOURCE.txt naming the published source and its SHA-256). Nothing else: rpk refuses
        anything else in a package of this kind.
SITE    the Library's site: the full source (the .dsc, Debian's .orig tarballs and the .debian.tar.xz with Debian's and
        Rudolf's patches) goes to SITE/source/NAME-VERSION-src.tar.xz (Wine is LGPL-2.1-or-later).

Refused (nothing laid out): a file the build's SHA256SUMS does not name or that does not match it; a .deb that is not a
+rudolf build of the one version, or for another architecture than amd64, i386 or all; the same package twice for one
architecture; a source package of another version; a build from a RudolfOS ref other than main (DEBSPKG_ANY_REF=1 lets a
test through); more packages than rpk takes (48). Debug symbols (-dbgsym) are left out.
Exits 4, nothing laid out, when a file that both architectures' packages of one name share differs: Debian could not install
them together. publish.sh leaves the package out then, and publishes the rest.
"""
import hashlib, os, re, shutil, subprocess, sys, tarfile, io

DEBS_MAX = 48                      # rpk.c's DEBS_MAX
VALUE_MAX = 399                    # rpk.c keeps a PKGINFO value to 400 bytes with its end
NAME = re.compile(r'^[a-z0-9][a-z0-9+.-]{1,59}$')
FILE = re.compile(r'^[A-Za-z0-9][A-Za-z0-9._+~-]{0,195}\.deb$')
EPOCH = 1760000000                 # the fixed time rpk-tool.py builds with: the same build gives the same bytes


def die(m):
    sys.exit('debspkg: ' + m)


def read_info(path):
    d = {}
    for l in open(path, encoding='utf-8'):
        if '=' in l and not l.lstrip().startswith('#'):
            k, v = l.split('=', 1); d[k.strip()] = v.strip()
    return d


def sha256(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()


def checked(folder):
    """every file of FOLDER (but SHA256SUMS) that SHA256SUMS names, matching it; anything else refuses the build"""
    sums = os.path.join(folder, 'SHA256SUMS')
    if not os.path.isfile(sums): die(f'{folder} has no SHA256SUMS')
    want = {}
    for l in open(sums):
        w = l.split()
        if not w: continue
        if len(w) != 2 or not re.fullmatch(r'[0-9a-f]{64}', w[0]) or '/' in w[1]: die(f'{sums}: a line that is not "SHA256 NAME": {l.strip()}')
        want[w[1].lstrip('*')] = w[0]
    out = []
    for f in sorted(os.listdir(folder)):
        p = os.path.join(folder, f)
        if f == 'SHA256SUMS' or os.path.isdir(p) or f == 'BUILT-FROM': continue
        if os.path.islink(p): die(f'{p} is a link')
        if f not in want: die(f'{p} is not in its SHA256SUMS')
        if sha256(p) != want[f]: die(f'{p} does not match its SHA256SUMS')
        out.append(p)
    return out


def control(deb):
    r = subprocess.run(['dpkg-deb', '-f', deb, 'Package', 'Version', 'Architecture'], capture_output=True, text=True)
    if r.returncode: die(f'{deb} is not a Debian package')
    f = dict(l.split(': ', 1) for l in r.stdout.splitlines() if ': ' in l)
    return f.get('Package', ''), f.get('Version', ''), f.get('Architecture', '')


def files_of(deb):
    """every file in a .deb: its path and what it is"""
    p = subprocess.Popen(['dpkg-deb', '--fsys-tarfile', deb], stdout=subprocess.PIPE); out = {}
    with tarfile.open(fileobj=p.stdout, mode='r|') as tf:
        for m in tf:
            if m.isdir(): continue
            if m.isfile():
                h = hashlib.sha256(); f = tf.extractfile(m)
                for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
                out[m.name] = h.hexdigest()
            else: out[m.name] = 'link ' + m.linkname
    p.stdout.close()
    if p.wait(): die(f'{deb} cannot be read')
    return out


def same_shared(debs, seen):
    """a package both architectures have is installed twice, side by side: dpkg refuses the second one when a file they
    share differs, and the whole installation stops (rudolf-wine 10.0~repack-6+rudolf1: the changelogs' dates)"""
    path = {os.path.basename(p): p for p in debs}
    for n in sorted({k[0] for k in seen if (k[0], 'amd64') in seen and (k[0], 'i386') in seen}):
        a, b = (path[seen[n, x]] for x in ('amd64', 'i386'))
        if subprocess.run(['dpkg-deb', '-f', a, 'Multi-Arch'], capture_output=True, text=True).stdout.strip() != 'same': continue
        x, y = files_of(a), files_of(b); bad = sorted(f for f in x if f in y and x[f] != y[f])
        if bad:
            print(f'{n}: both architectures have {", ".join(bad[:5])}' + (f' and {len(bad) - 5} more' if len(bad) > 5 else '') + ', and not the same: Debian refuses to install the two together')
            sys.exit(4)


def main(appdir, build, pkgdir, site):
    t = read_info(os.path.join(appdir, 'PKGINFO'))
    name = t.get('name', '')
    if t.get('kind') != 'debs': die(f'{appdir}: not a package of Debian packages (kind = debs)')
    if t.get('debian') != '13': die(f'{appdir}: debian = 13 is the only Debian a package is built for')
    # the .debs, both architectures
    debs, seen, version = [], {}, None
    for arch in ('amd64', 'i386'):
        d = os.path.join(build, arch)
        if not os.path.isdir(d): die(f'the build has no {arch}/')
        for p in checked(d):
            b = os.path.basename(p)
            if not b.endswith('.deb'): continue          # the .buildinfo and .changes stay with the build
            if not FILE.match(b): die(f'{b}: a file name rpk does not take')
            pkg, ver, a = control(p)
            if pkg.endswith('-dbgsym'): continue
            if not NAME.match(pkg): die(f'{b}: the package name {pkg!r} is not one Debian takes')
            if not re.search(r'\+rudolf[0-9]+$', ver): die(f'{b} ({pkg} {ver}) is not a +rudolf build')
            if a not in ('amd64', 'i386', 'all'): die(f'{b} is for {a}')
            if version is None: version = ver
            if ver != version: die(f'{b} is {ver}, the rest {version}: one build at a time')
            if (pkg, a) in seen: die(f'{pkg} ({a}) twice: {seen[pkg, a]} and {b}')
            seen[pkg, a] = b; debs.append(p)
    if not debs: die('the build holds no Debian packages')
    same_shared(debs, seen)
    names = sorted({k[0] for k in seen})
    if len(names) > DEBS_MAX: die(f'{len(names)} packages; rpk takes {DEBS_MAX} at most')
    # the source
    sd = os.path.join(build, 'source')
    if not os.path.isdir(sd): die('the build has no source/')
    srcfiles = checked(sd)
    dsc = [p for p in srcfiles if p.endswith('.dsc')]
    if len(dsc) != 1: die(f'source/ holds {len(dsc)} .dsc files, not one')
    dv = [l.split(':', 1)[1].strip() for l in open(dsc[0], encoding='utf-8', errors='replace') if l.startswith('Version:')]
    if dv != [version]: die(f'the source package is {dv[0] if dv else "of no version"}, the packages {version}')
    bf = open(os.path.join(sd, 'BUILT-FROM')).read().split() if os.path.isfile(os.path.join(sd, 'BUILT-FROM')) else []
    if len(bf) != 2 or not re.fullmatch(r'[0-9a-f]{40}', bf[1]): die('source/BUILT-FROM is not "REF COMMIT"')
    if bf[0] != 'main' and os.environ.get('DEBSPKG_ANY_REF') != '1': die(f'built from RudolfOS {bf[0]}, not main: not published')
    pd = os.path.join(sd, 'patches')
    if not os.path.isfile(os.path.join(pd, 'series')): die('source/patches has no series')
    fixes, pfiles = [], ['series']
    for l in open(os.path.join(pd, 'series'), encoding='utf-8'):
        if l.startswith('#') or not l.strip(): continue
        f, _, line = l.rstrip('\n').partition('\t')
        f = f.strip()
        if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._+-]*\.patch', f) or not os.path.isfile(os.path.join(pd, f)): die(f'series names {f!r}, which is not in source/patches')
        pfiles.append(f)
        if line.strip(): fixes.append(line.strip())
    # the full source, published beside the package
    os.makedirs(os.path.join(site, 'source'), exist_ok=True)
    src_name = f'{name}-{version}-src.tar.xz'
    src_out = os.path.join(site, 'source', src_name)
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w', format=tarfile.PAX_FORMAT) as tf:
        for p in sorted(srcfiles + [os.path.join(sd, 'SHA256SUMS')]):
            ti = tf.gettarinfo(p, arcname=f'{name}-{version}/' + os.path.basename(p))
            ti.mtime, ti.uid, ti.gid, ti.uname, ti.gname, ti.mode = EPOCH, 0, 0, '', '', 0o644
            with open(p, 'rb') as f: tf.addfile(ti, f)
    with open(src_out, 'wb') as f:
        f.write(subprocess.run(['xz', '-0', '-T1', '-c'], input=buf.getvalue(), capture_output=True, check=True).stdout)
    # the package's own files
    if os.path.exists(pkgdir): shutil.rmtree(pkgdir)
    os.makedirs(os.path.join(pkgdir, 'debs')); os.makedirs(os.path.join(pkgdir, 'source'))
    for p in debs: shutil.copyfile(p, os.path.join(pkgdir, 'debs', os.path.basename(p)))
    for f in pfiles: shutil.copyfile(os.path.join(pd, f), os.path.join(pkgdir, 'source', f))
    shutil.copyfile(os.path.join(sd, 'BUILT-FROM'), os.path.join(pkgdir, 'source', 'BUILT-FROM'))
    with open(os.path.join(pkgdir, 'source', 'SOURCE.txt'), 'w') as f:
        f.write(f'{name} {version}: Debian 13\'s Wine source package with Rudolf OS\'s patches (the ones here, in series\' order),\n'
                f'built from RudolfOS {bf[0]} {bf[1]}. Wine is LGPL-2.1-or-later. The full source:\n'
                f'  https://merciless146.github.io/rudolfos-library/source/{src_name}\n  SHA-256 {sha256(src_out)}\n'
                'Unpack it with tar, then dpkg-source -x on its .dsc.\n')
    info = dict(t)
    info['version'] = version
    info['debs'] = ' '.join(names)
    info['main'] = ' '.join(m for m in t.get('main', '').split() if m.split(':')[0] in names)
    if fixes:   # as many of the fixes' lines as rpk keeps; the rest named by count (all of them are in source/series)
        base = t.get('description', '') + ' Rudolf OS\'s fixes: '
        for n in range(len(fixes), -1, -1):
            more = '' if n == len(fixes) else (' and ' if n else '') + f'{len(fixes) - n} more (its source/series lists them)'
            d = (base + '; '.join(fixes[:n]) + more + '.').strip()
            if len(d.encode()) <= VALUE_MAX: break
        info['description'] = d
    for k, v in info.items():
        if '\n' in v or len(v.encode()) > VALUE_MAX: die(f'PKGINFO\'s {k} would be {len(v.encode())} bytes; rpk keeps {VALUE_MAX}')
        if v == 'from-build': die(f'PKGINFO\'s {k} was not filled from the build')
    order = ['name', 'version', 'kind', 'title', 'summary', 'icon', 'license', 'homepage', 'category', 'debian', 'debs', 'main', 'description']
    with open(os.path.join(pkgdir, 'PKGINFO'), 'w', encoding='utf-8') as f:
        for k in order + sorted(k for k in info if k not in order):
            if k in info and info[k] != '': f.write(f'{k} = {info[k]}\n')
    print(f'{name} {version}: {len(debs)} .deb files ({", ".join(names)}), {len(fixes)} fixes; source/{src_name}')


if __name__ == '__main__':
    if len(sys.argv) != 5: die(__doc__.strip().splitlines()[2].strip())
    main(*sys.argv[1:])
