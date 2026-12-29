#!/usr/bin/env python3
# A game's version, counted from its notes, so that no pull request has to choose a number. GPL-2.0-or-later.
#
# Every pull request that changes what the game ships adds ONE file of its own, apps/APP/notes/NAME.md (notes/README.md says
# how), and touches no version. The version is the base in PKGINFO with its last number raised by one for each note; a part
# of the package with a version of its own (Flashpoint) is raised by the notes that name it. So two pull requests can never
# want the same number or the same line, and the same tree always gives the same version (packages stay reproducible).
#
#   release.py version APP          the versions this tree is published as
#   release.py stamp APP STAGE      writes them into STAGE, a copy of the app laid out to be packed (tools/publish.sh)
#   release.py list APP             the notes, newest first, each with the version it came in (needs the git history)
#   release.py check APP REF        this commit against REF (the main it goes onto): a change to what is shipped raises the
#                                   version, no version ever goes down, and the notes are well formed
#   release.py byhand APP REF       for an app that keeps no notes (rudolf-rifthelm-maps): what it ships has changed since REF
#                                   only with a higher version in its PKGINFO
import os, re, subprocess, sys
TOP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
# APP: what holds a version: the file, and the word a note names it by (None: the package itself, raised by every note)
APPS = {'rudolf-rifthelm': [('Rifthelm', 'www/play.js', None), ('Flashpoint', 'www/flashpoint/flashpoint.js', 'Flashpoint')]}
# a file that names a part's version too, and is written with it: a pilot's page joins Flashpoint's rooms, which go by its number
ALSO = {'rudolf-rifthelm': [('Flashpoint', 'www/airfight.js')]}
SHARED = ['lib/gamekit/gamekit.js']   # packed into the game as well
BUILD = re.compile(r"^(const BUILD = \{name: '[^']+', version: ')(\d+\.\d+\.\d+)('\};)", re.M)
PKG = re.compile(r'^(version *= *)(\d+\.\d+\.\d+)( *)$', re.M)
NAME = re.compile(r'[a-z0-9][a-z0-9-]{1,60}\.md')

def die(m): sys.exit('release: ' + m)
def git(*a, ok=False):
    r = subprocess.run(['git', '-C', TOP, *a], capture_output=True, text=True)
    if r.returncode and not ok: die(f'git {" ".join(a)}: {r.stderr.strip()}')
    return None if r.returncode else r.stdout
def read(path, ref=None):
    if ref: return git('show', f'{ref}:{path}', ok=True)
    try: return open(os.path.join(TOP, path), encoding='utf-8').read()
    except FileNotFoundError: return None
def names(app, ref=None):
    d = f'apps/{app}/notes'
    if ref: l = [os.path.basename(p) for p in git('ls-tree', '--name-only', ref, d + '/').split('\n') if p]
    else: l = os.listdir(os.path.join(TOP, d)) if os.path.isdir(os.path.join(TOP, d)) else []
    return sorted(n for n in l if n != 'README.md' and n.endswith('.md'))
def one(rx, text, where):
    m = rx.findall(text or '')
    if len(m) != 1: die(f'{where}: its version line was found {len(m)} times, not once')
    return m[0][1]
def parse(text, where):
    """a note's title and the parts it raises besides the package"""
    ls = (text or '').split('\n')
    if not ls[0].startswith('# ') or not ls[0][2:].strip(): die(f'{where}: its first line is "# " and what changed')
    raises = []
    for l in ls[1:4]:
        m = re.fullmatch(r'Raises: *(.+?) *', l)
        if m: raises = [x.strip() for x in m[1].split(',')]
    return ls[0][2:].strip(), raises
def up(v, n): a, b, c = v.split('.'); return f'{a}.{b}.{int(c) + n}'
def num(v): return tuple(int(x) for x in v.split('.'))
def versions(app, ref=None):
    """{'Rifthelm': (base, version), ...}, the package's own first"""
    at, words = f'apps/{app}', {w for _, _, w in APPS[app] if w}
    notes = [parse(read(f'{at}/notes/{n}', ref), f'notes/{n}') + (n,) for n in names(app, ref)]
    for _, r, n in notes:
        bad = [x for x in r if x not in words]
        if bad: die(f'notes/{n}: Raises: names {", ".join(bad)}; it can name {", ".join(sorted(words))}')
    pkg, out = one(PKG, read(f'{at}/PKGINFO', ref), 'PKGINFO'), {}
    for part, path, word in APPS[app]:
        base = one(BUILD, read(f'{at}/{path}', ref), path)
        if not word and base != pkg: die(f'{path} says {base} and PKGINFO {pkg}: the base is the same in both')
        out[part] = (base, up(base, sum(1 for _, r, _ in notes if not word or word in r)))
    for part, path in ALSO.get(app, []):
        t = read(f'{at}/{path}', ref)
        if t is not None and one(BUILD, t, path) != out[part][0]: die(f'{path} says {one(BUILD, t, path)} and {part} {out[part][0]}: the base is the same in both')
    return out

def stamp(app, stage):
    v = versions(app)
    def put(path, rx, new):
        p = os.path.join(stage, path); s = open(p, encoding='utf-8').read(); one(rx, s, path)
        open(p, 'w', encoding='utf-8').write(rx.sub(lambda m: m[1] + new + m[3], s))
    put('PKGINFO', PKG, v[APPS[app][0][0]][1])
    for part, path, _ in APPS[app]: put(path, BUILD, v[part][1])
    for part, path in ALSO.get(app, []):
        if os.path.exists(os.path.join(stage, path)): put(path, BUILD, v[part][1])
    print(f'{app}: ' + ', '.join(f'{k} {b}' for k, (_, b) in v.items()))

def listing(app):
    d = f'apps/{app}/notes/'; order = []
    # the merges into main, oldest first: a note is counted from the merge that brought it
    for l in git('log', '--first-parent', '--diff-merges=first-parent', '--diff-filter=A', '--reverse', '--name-only', '--format=', '--', d).split('\n'):
        n = os.path.basename(l)
        if l and n != 'README.md' and n in names(app) and n not in order: order.append(n)
    order += [n for n in names(app) if n not in order]
    base = {p: b for p, (b, _) in versions(app).items()}; k = dict.fromkeys(base, 0); out = []
    for n in order:
        title, r = parse(read(d + n), n); t = []
        for part, _, word in APPS[app]:
            if not word or word in r: k[part] += 1; t.append(f'{part} {up(base[part], k[part])}')
        out.append(f'{", ".join(t)}: {title} (notes/{n})')
    print('\n'.join(reversed(out)) or 'no notes since the base')

def check(app, ref):
    for n in names(app):
        if not NAME.fullmatch(n): die(f'notes/{n}: a name is lower-case letters, digits and -, ending in .md')
    new = versions(app)
    if read(f'apps/{app}/PKGINFO', ref) is None: print('a new app'); return
    old = versions(app, ref); first = APPS[app][0][0]
    for p in new:
        if num(new[p][1]) < num(old[p][1]):
            die(f'{p} would go down from {old[p][1]} to {new[p][1]}, and computers that have it would not update. A note is never '
                'taken out or renamed: a revert keeps the note it reverts and adds one of its own')
        if new[p][0] != old[p][0] and num(new[p][0])[:2] == num(old[p][0])[:2]:
            die(f'{p}\'s number was raised by hand ({old[p][0]} to {new[p][0]}): put {old[p][0]} back and add '
                f'apps/{app}/notes/NAME.md instead (its README.md says how); the last number is counted from the notes')
    changed = [f for f in git('diff', '--name-only', ref, '--', f'apps/{app}/www', f'apps/{app}/PKGINFO', *SHARED).split('\n') if f]
    if changed and num(new[first][1]) <= num(old[first][1]):
        die(f'what {first} ships has changed ({", ".join(changed[:4])}) and it has no note: add apps/{app}/notes/NAME.md (its README.md says how)')
    print(f'{app}: ' + ', '.join(f'{p} {old[p][1]} -> {new[p][1]}' for p in new) + f'; {len(changed)} shipped files changed')

def byhand(app, ref):
    new = one(PKG, read(f'apps/{app}/PKGINFO'), 'PKGINFO'); was = read(f'apps/{app}/PKGINFO', ref)
    if was is None: print(f'{app}: a new app, {new}'); return
    old = one(PKG, was, 'PKGINFO')
    changed = [f for f in git('diff', '--name-only', ref, '--', f'apps/{app}/www', f'apps/{app}/PKGINFO').split('\n') if f]
    if num(new) < num(old): die(f'{app} would go down from {old} to {new}, and computers that have it would not update')
    if changed and num(new) <= num(old): die(f'what {app} ships has changed ({", ".join(changed[:4])}): raise the version in its PKGINFO ({old})')
    print(f'{app}: {old} -> {new}; {len(changed)} shipped files changed')

if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == 'byhand' and len(a) == 3 and a[1] not in APPS: byhand(a[1], a[2]); sys.exit(0)
    n = {'version': 2, 'stamp': 3, 'list': 2, 'check': 3}.get(a[0] if a else '')
    if n != len(a): die('version APP | stamp APP STAGE | list APP | check APP REF | byhand APP REF')
    if a[1] not in APPS: die(f'{a[1]} does not count its version from notes')
    if a[0] == 'version': print('\n'.join(f'{k} {b}' for k, (_, b) in versions(a[1]).items()))
    else: {'stamp': stamp, 'list': listing, 'check': check}[a[0]](*a[1:])
