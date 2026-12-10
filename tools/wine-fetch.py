#!/usr/bin/env python3
"""The newest build of Rudolf's Wine to publish (RudolfOS docs/plan-1.6.4.md Part 9, item 3). GPL-2.0-or-later.

  wine-fetch.py OUT        (GH_TOKEN; run in the Library's own workflow, GITHUB_REPOSITORY and GITHUB_REPOSITORY_ID set)

Finds the newest run of .github/workflows/wine-build.yml on main (a scheduled or hand-started run of this repository,
never a pull request's) that kept all three of its artifacts, rudolf-wine-VERSION-HASH-amd64, -i386 and -source,
unexpired and of one VERSION-HASH, and downloads them into OUT/amd64, OUT/i386 and OUT/source. Prints the run and the
build's name. Exits 3, downloading nothing, when there is none (the package is then left out of this publish); exits 1
on any other failure.

The GitHub calls go through `gh` (GH: another command standing in for it, for the test).
"""
import json, os, re, subprocess, sys

GH = os.environ.get('GH', 'gh')
WORKFLOW = '.github/workflows/wine-build.yml'
ART = re.compile(r'^rudolf-wine-(.+)-([0-9a-f]{12})-(amd64|i386|source)$')


def gh(*a):
    r = subprocess.run([GH, *a], capture_output=True, text=True)
    if r.returncode: sys.exit(f'wine-fetch: gh {" ".join(a)}: {r.stderr.strip()}')
    return r.stdout


def main(out):
    repo, rid = os.environ['GITHUB_REPOSITORY'], int(os.environ['GITHUB_REPOSITORY_ID'])
    runs = {}
    for page in range(1, 11):
        a = json.loads(gh('api', f'repos/{repo}/actions/artifacts?per_page=100&page={page}'))['artifacts']
        for x in a:
            m = ART.match(x.get('name', ''))
            w = x.get('workflow_run') or {}
            if not m or x.get('expired') or w.get('head_branch') != 'main' or w.get('head_repository_id') != rid: continue
            r = runs.setdefault(w['id'], {'when': x.get('created_at', ''), 'arts': {}})
            r['arts'].setdefault(m.group(1) + '-' + m.group(2), {})[m.group(3)] = x['name']
        if len(a) < 100: break
    for run_id in sorted(runs, key=lambda i: (runs[i]['when'], i), reverse=True):
        full = [(b, n) for b, n in runs[run_id]['arts'].items() if set(n) == {'amd64', 'i386', 'source'}]
        if len(full) != 1: continue
        info = json.loads(gh('api', f'repos/{repo}/actions/runs/{run_id}'))
        # the run itself: this workflow, on main, of this repository, started by the schedule or by hand
        if info.get('path') != WORKFLOW or info.get('event') not in ('schedule', 'workflow_dispatch') \
                or info.get('head_branch') != 'main' or (info.get('head_repository') or {}).get('id') != rid:
            continue
        build, names = full[0]
        for arch in ('amd64', 'i386', 'source'):
            d = os.path.join(out, arch); os.makedirs(d, exist_ok=True)
            if os.listdir(d): sys.exit(f'wine-fetch: {d} is not empty')
            gh('run', 'download', str(run_id), '-R', repo, '-n', names[arch], '-D', d)
        print(f'run {run_id}: rudolf-wine {build}')
        return 0
    print('wine-fetch: no complete build of Rudolf\'s Wine from main is kept (run "Rudolf\'s Wine, built" on main)', file=sys.stderr)
    return 3


if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__.strip().splitlines()[2].strip())
    sys.exit(main(sys.argv[1]))
