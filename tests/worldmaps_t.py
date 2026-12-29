#!/usr/bin/env python3
"""tools/worldmaps.py, Rifthelm's world maps (docs/plan-rifthelm-ultra-worlds.md, Part 2, item 6): the same file from
the same seed, every map's edges joined east to west and closed at the poles, the counts and tags as the manifest says. And the maps'
package has them all, as this tool makes them (Part 3).
GPL-2.0-or-later.

  python3 tests/worldmaps_t.py          (numpy and OpenCV; about two minutes)
"""
import hashlib, json, os, shutil, subprocess, sys, tempfile
import numpy as np
TOP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path.insert(0, os.path.join(TOP, 'tools'))
import worldmaps as wm

n = bad = 0
def ok(cond, what, more=''):
    global n, bad
    n += 1
    if cond: print(f'ok {n} {what}')
    else: bad += 1; print(f'NOT OK {n} {what} {more}')
def sha(b): return hashlib.sha256(b).hexdigest()
TOOL = os.path.join(TOP, 'tools', 'worldmaps.py')

# ---- the sets, before a single map is made
todo = wm.plan(); by = {s: [i for t, i in todo if t == s] for s, _ in wm.SETS}
ok([len(by[s]) for s, _ in wm.SETS] == [1024, 512, 512, 1024] and len(todo) == 3072, 'four sets: 1,024 / 512 / 512 / 1,024 maps, 3,072 in all')
rc = {(s, i): wm.recipe(s, i) for s, i in todo}
ok(all(sum(1 for i in by[s] if rc[s, i]['locked']) * 4 == len(by[s]) for s, _ in wm.SETS), 'a quarter of each set is made for a tidally locked world')
ok(all({rc[s, i]['locked'] for i in by[s]} == {None, 'basin', 'highland'} for s, _ in wm.SETS), 'locked maps of both kinds in every set: a basin or a highland under the star')
ok(len({r['seed'] for r in rc.values()}) == 3072, 'every map has a seed of its own')
ok(all(r['form'] in ('continents', 'islands') and 0 <= r['volcanic'] <= 1 and 0 <= r['craters'] <= 60 for r in rc.values()), 'every tag asked for is one the manifest allows')
isl = {s: sum(1 for i in by[s] if rc[s, i]['form'] == 'islands') / len(by[s]) for s, _ in wm.SETS}
ok(all(abs(isl[s] - wm.KIND[s]['islands']) < 0.06 for s in isl) and all(0 < v < 0.5 for v in isl.values()), 'continents and islands in every set, in the shares set', str(isl))
crat = {s: sum(1 for i in by[s] if rc[s, i]['craters']) / len(by[s]) for s, _ in wm.SETS}
ok(crat['earthlike'] < 0.1 and crat['habitable'] > 0.4 and crat['traces'] > 0.3, 'craters are rare on Earth-like maps and common on the lifeless ones', str(crat))
ok(all(any(rc[s, i]['volcanic'] >= 0.5 for i in by[s]) and any(rc[s, i]['volcanic'] == 0 for i in by[s]) for s, _ in wm.SETS), 'volcanic and quiet maps in every set')
ok(wm.recipe('living', 7) == wm.recipe('living', 7) and wm.seed_of('living', 7) != wm.seed_of('traces', 7), 'a seed comes from the set and the number, the same each time')

# ---- the same file from the same seed
q0, d0, e0 = wm.make('earthlike', 0); q0b, d0b, e0b = wm.make('earthlike', 0)
ok(d0 == d0b and e0 == e0b and np.array_equal(q0, q0b), 'the same seed gives the same file and the same entry, made twice')
tmp = tempfile.mkdtemp(prefix='worldmaps_t.')
try:
    r = subprocess.run([sys.executable, TOOL, 'one', 'earthlike', '0', os.path.join(tmp, 'one.webp')], capture_output=True, text=True)
    ok(r.returncode == 0 and open(os.path.join(tmp, 'one.webp'), 'rb').read() == d0 and json.loads(r.stdout) == e0, 'and the same again from another run of the tool', r.stderr[-300:])
    # heights kept from the tool as it stood when these were written: another computer, or a later numpy, gives them too.
    # A change to the making on purpose raises worldmaps.VERSION and writes these again.
    KEPT = {('earthlike', 0): 'fcc9e3d56c3ff7000f3828240b120b27b19a58c15ba27ec69597680eecfef2d0',
            ('habitable', 3): 'c82df9c7394eb04c83c7259bf10d35149a5b1d7d19fb9feee537ae54ceafa1f5'}
    q3, d3, e3 = wm.make('habitable', 3)
    got = {('earthlike', 0): sha(q0.tobytes()), ('habitable', 3): sha(q3.tobytes())}
    ok(wm.VERSION == 2 and got == KEPT, 'the heights are those kept here (version 2 of the making)', str(got))

    # ---- the manifest and the files, built twice
    a, b = os.path.join(tmp, 'a'), os.path.join(tmp, 'b')
    ma = wm.build(a, per_set=1, jobs=2, quiet=True); mb = wm.build(b, per_set=1, jobs=1, quiet=True)
    ta, tb = open(os.path.join(a, 'maps.json'), 'rb').read(), open(os.path.join(b, 'maps.json'), 'rb').read()
    ok(ta == tb and all(open(os.path.join(a, e['file']), 'rb').read() == open(os.path.join(b, e['file']), 'rb').read() for e in ma['maps']),
       'two builds give the same manifest and the same files, byte for byte, one at a time or two at once')
    m = json.loads(ta)
    ok(m['format'] == 1 and (m['width'], m['height']) == (1024, 512) and m['encoding'] == 'webp-q85-8bit' and m['complete'] is False
       and [e['id'] for e in m['maps']] == ['earthlike-0000', 'living-0000', 'traces-0000', 'habitable-0000'], 'the manifest names its format, the size, the encoding and its maps in order')
    ok(all(m['sets'][s] == {'count': 1, 'of': k, 'locked': 0} for s, k in wm.SETS), 'each set says how many maps it holds, of how many, and how many for locked worlds')
    KEYS = ['id', 'set', 'file', 'seed', 'form', 'locked', 'volcanic', 'craters', 'rough', 'high', 'lands', 'largest', 'shore', 'levels', 'bytes', 'sha256']
    ok(all(list(e) == KEYS for e in m['maps']), "every map's entry has the tags the format lists, in its order")
    full = wm.manifest([dict(set=s, locked=rc[s, i]['locked']) for s, i in todo])
    ok(full['complete'] is True and [(v['count'], v['of'], v['locked']) for v in full['sets'].values()] == [(1024, 1024, 256), (512, 512, 128), (512, 512, 128), (1024, 1024, 256)],
       'the full manifest counts 1,024 / 512 / 512 / 1,024, a quarter of each for locked worlds')

    # ---- every map made here: the file, its edges, its poles, its tags
    made = [(wm.decode(open(os.path.join(a, e['file']), 'rb').read()), open(os.path.join(a, e['file']), 'rb').read(), e) for e in m['maps']]
    made.append((wm.decode(d3), d3, e3)); raw = {'earthlike-0000': q0, 'habitable-0003': q3}
    lk = {k: next(i for i in by['earthlike'] if rc['earthlike', i]['locked'] == k) for k in ('basin', 'highland')}
    for k, i in lk.items():
        q, d, e = wm.make('earthlike', i); made.append((wm.decode(d), d, e)); raw[e['id']] = q
    ok(all(d[:4] == b'RIFF' and d[8:12] == b'WEBP' and q.shape == (512, 1024) and q.dtype == np.uint8 for q, d, e in made), 'a map is a WebP picture, 1024 by 512, 8 bits')
    ok(all(e['bytes'] == len(d) and e['sha256'] == sha(d) and e['bytes'] < 40000 for q, d, e in made), "the manifest's size and checksum are the file's; no map over 40 KB",
       str([e['bytes'] for q, d, e in made]))
    ok(all(q.min() == 0 and q.max() == 255 for q in raw.values()), 'the heights as made use the whole of 0 to 255')
    def seam(q):
        f = q.astype(int); return int(np.abs(f[:, 0] - f[:, -1]).max()), int(np.abs(np.diff(f, axis=1)).max()), float(np.abs(f[:, 0] - f[:, -1]).mean()), float(np.abs(np.diff(f, axis=1)).mean())
    s_raw = {k: seam(q) for k, q in raw.items()}
    ok(all(s[0] <= s[1] and s[2] <= 3 * s[3] + 1 for s in s_raw.values()), 'east joins west: the step from the last column to the first is no more than between neighbours anywhere', str(s_raw))
    s_file = {e['id']: seam(q) for q, d, e in made}
    ok(all(s[0] <= s[1] + 8 and s[2] <= 3 * s[3] + 2 for s in s_file.values()), 'and still so in the file as stored', str(s_file))
    ok(all(len(set(q[0].tolist())) == 1 and len(set(q[-1].tolist())) == 1 for q in raw.values()), 'closed at the poles: the first and the last row are one height each')
    ok(all(int(q[r].max()) - int(q[r].min()) <= 8 for q, d, e in made for r in (0, -1)), 'and within a few steps of one height in the file as stored',
       str([(int(q[0].max()) - int(q[0].min()), int(q[-1].max()) - int(q[-1].min())) for q, d, e in made]))
    def spread(q, r): return float(q[r].astype(float).std())
    ok(all(spread(q, r) <= spread(q, r2) + 1.5 for q in raw.values() for r, r2 in ((1, 12), (-2, -13))), 'the rows draw together towards a pole, with no sudden band')
    def near(e, ms): return (abs(e['high'] - ms['high']) <= 0.03 and abs(e['rough'] - ms['rough']) <= 0.06 and abs(e['largest'] - ms['largest']) <= 0.06
                             and all(abs(x - y) <= 4 for x, y in zip(e['levels'], ms['levels'])))
    ok(all(near(e, wm.measure(q, e['shore'])) for q, d, e in made), "the tags read again from the stored file are the manifest's (high ground, roughness, largest land, levels)")
    ok(all(e['levels'] == sorted(e['levels']) and len(e['levels']) == 9 and 0 < e['shore'] < 255 and 0.03 < e['high'] < 0.75 and 0 < e['rough'] <= 1 and e['lands'] >= 1 for q, d, e in made),
       'the levels rise, the shore lies inside the range, and there is high ground and low', str([(e['high'], e['rough'], e['lands']) for q, d, e in made]))
    _, cl = wm.the_grid(); area = cl[:, None] * np.ones(1024)[None, :]
    ok(all(abs(float(area[q <= e['levels'][4]].sum() / area.sum()) - 0.5) < 0.06 for q, d, e in made), 'half the surface lies at or below the fifth level')
    ok(all(e['form'] == rc[e['set'], int(e['id'][-4:])]['form'] and e['locked'] == rc[e['set'], int(e['id'][-4:])]['locked']
           and e['craters'] == rc[e['set'], int(e['id'][-4:])]['craters'] and e['volcanic'] == rc[e['set'], int(e['id'][-4:])]['volcanic'] for q, d, e in made),
       'a map carries the tags it was asked for (continents or islands, locked, volcanic, craters)')
    # the point under the star is the map's middle: longitude 0 on the equator
    (x, y, z), _ = wm.the_grid(); under = x > 0.75
    def lift(q): return float((q * area)[under].sum() / area[under].sum()) - float((q * area)[~under].sum() / area[~under].sum())
    lifts = {k: lift(raw[f'earthlike-{i:04d}']) for k, i in lk.items()}
    ok(lifts['basin'] < -8 and lifts['highland'] > 8, 'a locked map has its basin, or its highland, under the star', str(lifts))
    ok(abs(lift(q0)) < max(abs(v) for v in lifts.values()), 'and a map not made for a locked world has neither there', str(lift(q0)))

    # ---- no grid in the land. Version 1's ridges and valleys lay along the map's rows and columns too often: its
    # noise stood on lattices square to the map, and its water ran in eight directions only
    def lean(f, on, power):
        """how much oftener than any other way the slopes (power 4), or the ridges and valleys (power 2), of f run along
        the map's rows and columns: 0 no way more than another, 1 all of them (-1: all along the diagonals)"""
        c = np.maximum(cl, 0.03)[:, None]; p = wm.padded(f)
        if power == 4: v = (p[1:-1, 2:] - p[1:-1, :-2]) / c + 1j * (p[2:, 1:-1] - p[:-2, 1:-1])
        else: v = ((p[1:-1, 2:] + p[1:-1, :-2] - 2 * f) / c ** 2 - (p[2:, 1:-1] + p[:-2, 1:-1] - 2 * f)) / 2 + 1j * (p[2:, 2:] + p[:-2, :-2] - p[2:, :-2] - p[:-2, 2:]) / 4 / c
        v = v[on]; a = np.abs(v); return float((a * ((v / np.maximum(a, 1e-12)) ** power).real).sum() / a.sum())
    seen = {}; erode = wm.erode
    def watched(h, R, g): seen['before'] = h; seen['after'] = erode(h, R, g); return seen['after']
    wm.erode = watched; ridges, rivers, cliffs = [], [], []
    try:
        for s, i in [(s, i) for s, _ in wm.SETS for i in (1, 2)]:
            h = wm.heights(rc[s, i]); b = seen['before']
            deep = (b > 0.02) & (cl > 0.8)[:, None]                        # land, and no nearer the poles than 37 degrees
            for d in (1, 2, 3):
                for ax in (0, 1): deep &= (np.roll(b, d, ax) > 0.02) & (np.roll(b, -d, ax) > 0.02)
            ridges.append(lean(wm.blur(h, 4), deep, 2)); rivers.append(lean(b - seen['after'], deep, 4))
            st = np.abs(b - np.roll(b, 1, 1)); by_it = np.maximum(np.roll(st, 1, 1), np.roll(st, -1, 1))
            cliffs.append(int(((st > 0.15) & (st > 5 * (by_it + 0.02)))[60:-60].sum()))
    finally: wm.erode = erode
    print('  ridges', np.round(ridges, 3), 'rivers', np.round(rivers, 3), 'cliffs', cliffs)
    ok(abs(np.mean(ridges)) < 0.05, "no grid: the land's ridges and valleys run along the map's rows and columns no oftener than any other way (version 1: 0.10 on these measures)", str(ridges))
    ok(abs(np.mean(rivers)) < 0.04, 'and neither do the valleys its rivers cut (version 1: 0.05)', str(rivers))
    ok(np.mean(cliffs) < 60, 'and no cliff one pixel wide along a line where plates or land and sea change (version 1: about 450 pixels of them a map)', str(cliffs))

    # ---- the contact sheet and the tool's words
    sh1 = wm.sheet(a, os.path.join(tmp, 'sheet.jpg')); sh2 = wm.sheet(a, os.path.join(tmp, 'grey.jpg'), grey=True)
    ok(sh1 == sh2 and sh1[0] > 300 and sh1[1] > 600 and os.path.getsize(os.path.join(tmp, 'sheet.jpg')) > 20000 and os.path.getsize(os.path.join(tmp, 'grey.jpg')) > 10000,
       'the contact sheet is drawn, tinted and grey', str(sh1))
    r = subprocess.run([sys.executable, TOOL, 'plan'], capture_output=True, text=True)
    ok(r.returncode == 0 and '3072 maps, 1024 by 512, 8-bit WebP at quality 85' in r.stdout and 'earthlike   1024 maps, 256 for locked worlds' in r.stdout, 'the tool tells its plan', r.stdout)
    r = subprocess.run([sys.executable, TOOL, 'one', 'living', '512', os.path.join(tmp, 'no.webp')], capture_output=True, text=True)
    ok(r.returncode != 0 and not os.path.exists(os.path.join(tmp, 'no.webp')), 'a map past the end of its set is refused')

    # ---- what the maps' package carries (apps/rudolf-rifthelm-maps/www): the full sets, as their manifest says
    MAPS, FULL = os.path.join(TOP, 'apps', 'rudolf-rifthelm-maps', 'www'), os.path.join(TOP, 'docs', 'rifthelm-worldmaps.json')
    wrong = wm.check(MAPS, FULL)
    ok(not wrong, "the package holds all 3,072 maps and their list, each the manifest's byte for byte, and nothing else", str(wrong[:5]))
    fm = json.load(open(FULL, encoding='utf-8')); fe = {e['id']: e for e in fm['maps']}
    ok(all(e['seed'] == rc[e['set'], int(e['id'][-4:])]['seed'] and e['form'] == rc[e['set'], int(e['id'][-4:])]['form'] and e['locked'] == rc[e['set'], int(e['id'][-4:])]['locked'] for e in fm['maps'])
       and all(v['count'] == v['of'] for v in fm['sets'].values()), 'and every one of them comes from the seed this tool gives it, whole sets')
    # the heights in the game are those made here (a WebP file's bytes may differ with the writer's version, its heights by a step or two)
    same = [(e['id'], int(np.abs(wm.decode(open(os.path.join(MAPS, e['file']), 'rb').read()).astype(int) - q.astype(int)).max())) for q, d, e in made]
    ok(all(v <= 2 for _, v in same), 'made again here, seven of them give the heights the package has', str(same))
    ok(all({k: v for k, v in fe[e['id']].items() if k not in ('bytes', 'sha256')} == {k: v for k, v in e.items() if k not in ('bytes', 'sha256')} for q, d, e in made), 'and the same tags')
    part = os.path.join(tmp, 'part'); os.makedirs(part)
    r = subprocess.run([sys.executable, TOOL, 'ship', a, part, os.path.join(part, 'm.json')], capture_output=True, text=True)
    ok(r.returncode != 0 and not os.listdir(part), 'a part of the sets is not taken for the package')
finally:
    shutil.rmtree(tmp, ignore_errors=True)

print(f'{n - bad} of {n}')
sys.exit(1 if bad else 0)
