# catalog.json for the App Store's Library tab: each app's title, icon, summary, description, category, licence,
# version, download size and installed size. Read from apps/*/PKGINFO and the built packages. GPL-2.0-or-later.
#   catalog.py APPS_DIR SITE_DIR
# (RudolfOS 1.6.4 Part 9, item 3) Each app's details are the built package's own PKGINFO (a package of Debian packages,
# kind debs, has its version and list filled from its build); one of that kind that was not built is left out.
# (Part 18, item 6) DVD playback (kind dvdcss) is never in the catalog: the Media Player offers it for a protected DVD (its "Get it"),
# with what it fetches and an administrator's prompt; rpk finds it in the signed package list.
import json, os, subprocess, sys, hashlib
apps, site = sys.argv[1], sys.argv[2]
def built_info(rpk):
    r = subprocess.run(['unsquashfs', '-cat', rpk, 'PKGINFO'], capture_output=True, text=True)
    if r.returncode: sys.exit(f'catalog: cannot read {rpk}\'s PKGINFO')
    return {k.strip(): v.strip() for k, v in (l.split('=', 1) for l in r.stdout.splitlines() if '=' in l and not l.lstrip().startswith('#'))}
def info(p):
    d = {}
    for l in open(p, encoding='utf-8'):
        if '=' in l and not l.lstrip().startswith('#'):
            k, v = l.split('=', 1); d[k.strip()] = v.strip()
    return d
out = []
for n in sorted(os.listdir(apps)):
    p = os.path.join(apps, n, 'PKGINFO')
    if not os.path.isfile(p): continue
    i = info(p); rpk = os.path.join(site, i['name'] + '.rpk')
    if i.get('kind') == 'dvdcss': print(f'catalog: {i["name"]} is offered by the Media Player, left out'); continue
    if not os.path.isfile(rpk) and i.get('kind') == 'debs': print(f'catalog: {i["name"]} not built, left out'); continue
    if not os.path.isfile(rpk) and i.get('spell'): print(f'catalog: {i["name"]} not laid out, left out'); continue
    if not os.path.isfile(rpk): sys.exit(f'catalog: {rpk} was not built')
    i = built_info(rpk)
    # (a package of Debian packages is kept as it is downloaded: its .deb files are what it holds)
    inst = os.path.getsize(rpk) if i.get('kind') == 'debs' or i.get('spell') else \
        sum(os.path.getsize(os.path.join(r, f)) for d in ('www', 'maps') for r, _, fs in os.walk(os.path.join(apps, n, d)) for f in fs)   # (maps: Rifthelm's, packed as www/maps)
    src = os.path.join('source', i['name'] + '-' + i['version'] + '-src.tar.xz')
    out.append({k: i.get(k, '') for k in ('name', 'version', 'kind', 'title', 'summary', 'description', 'icon', 'category', 'license', 'homepage')}
               | {'download': os.path.getsize(rpk), 'installed': inst, 'sha256': hashlib.sha256(open(rpk, 'rb').read()).hexdigest(),
                  'source': src if os.path.isfile(os.path.join(site, src)) else ''})
json.dump({'catalog': 1, 'apps': out}, open(os.path.join(site, 'catalog.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'catalog.json: {len(out)} apps')
