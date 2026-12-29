/* tools/release.py: Rifthelm's and Flashpoint's versions counted from the notes (apps/rudolf-rifthelm/notes/README.md): what is
   counted, stamped, listed and refused, in a small repository made for it; and this repository's own notes. Node, git, python3. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {spawnSync} = require('child_process');
let n = 0, bad = 0; const ok = (what, c, x) => { n++; if (!c) bad++; console.log((c ? 'ok ' : 'FAIL ') + what + (c ? '' : ' - ' + JSON.stringify(x))) };
const top = path.join(__dirname, '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'release-')), A = 'apps/rudolf-rifthelm/';
const put = (f, s) => { f = path.join(D, f); fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, s) }, get = f => fs.readFileSync(path.join(D, f), 'utf8');
const run = (c, ...a) => { const r = spawnSync(c, a, {cwd: D, encoding: 'utf8'}); return {r: r.status, o: (r.stdout + r.stderr).trim()} };
const git = (...a) => { const r = run('git', '-c', 'user.name=t', '-c', 'user.email=t@localhost', '-c', 'commit.gpgsign=false', '-c', 'merge.renames=false', ...a); if (r.r) throw new Error(a.join(' ') + ': ' + r.o); return r.o };
const rel = (...a) => run('python3', 'tools/release.py', ...a), G = 'rudolf-rifthelm', commit = m => { git('add', '-A'); git('commit', '-qm', m) };
try {
	put('tools/release.py', fs.readFileSync(path.join(top, 'tools/release.py'), 'utf8'));
	put(A + 'PKGINFO', 'name = rudolf-rifthelm\nversion = 0.9.119\n'); put('lib/gamekit/gamekit.js', 'kit\n');
	put(A + 'www/play.js', "const BUILD = {name: 'Rifthelm', version: '0.9.119'};\nONE\n\n\n\nTWO\n"); put(A + 'www/flashpoint/flashpoint.js', "const BUILD = {name: 'Rifthelm: Flashpoint', version: '0.39.0'};\n");
	put(A + 'www/airfight.js', "x\nconst BUILD = {name: 'Rifthelm: Flashpoint', version: '0.39.0'};\n"); put(A + 'notes/README.md', 'how\n'); git('init', '-q', '-b', 'main'); commit('base');
	let r = rel('version', G); ok('1. no notes: the base itself', r.o == 'Rifthelm 0.9.119\nFlashpoint 0.39.0', r);
	/* two pull requests from the same main, each with its note */
	git('checkout', '-qb', 'z-first'); put(A + 'notes/z-first.md', '# The first in\nRaises: Flashpoint\n\nText.\n'); put(A + 'www/play.js', get(A + 'www/play.js').replace('ONE', 'ONE1')); commit('z');
	r = rel('check', G, 'main'); ok('2. a change with its note passes, and says both numbers', !r.r && /Rifthelm 0\.9\.119 -> 0\.9\.120, Flashpoint 0\.39\.0 -> 0\.39\.1/.test(r.o), r);
	git('checkout', '-q', 'main'); git('checkout', '-qb', 'a-second'); put(A + 'notes/a-second.md', '# The second in\n\nText.\n'); put(A + 'www/play.js', get(A + 'www/play.js').replace('TWO', 'TWO1')); commit('a');
	git('checkout', '-q', 'main'); git('merge', '-q', '--no-ff', '-m', 'one', 'z-first');
	let clean = true; try { git('merge', '-q', '--no-ff', '-m', 'two', 'a-second') } catch (e) { clean = String(e) }
	ok('3. the two merge one after the other with no conflict', clean === true, clean);
	r = rel('version', G); ok('4. each raised Rifthelm by one, and only the note that names it Flashpoint', r.o == 'Rifthelm 0.9.121\nFlashpoint 0.39.1', r);
	r = rel('list', G); ok('5. the list gives each note the version it came in, by the order of the merges', r.o == 'Rifthelm 0.9.121: The second in (notes/a-second.md)\nRifthelm 0.9.120, Flashpoint 0.39.1: The first in (notes/z-first.md)', r);
	r = rel('check', G, 'HEAD^1'); ok('6. the merge itself passes against main as it was (as GitHub checks it)', !r.r, r);
	put('stage/PKGINFO', get(A + 'PKGINFO')); fs.cpSync(path.join(D, A, 'www'), path.join(D, 'stage/www'), {recursive: true}); r = rel('stamp', G, 'stage');
	ok('7. stamped into the copy to be packed, all four places, and the source left alone', !r.r && /version = 0\.9\.121\n/.test(get('stage/PKGINFO')) && /'Rifthelm', version: '0\.9\.121'/.test(get('stage/www/play.js')) && /'0\.39\.1'/.test(get('stage/www/flashpoint/flashpoint.js')) && /'0\.39\.1'/.test(get('stage/www/airfight.js')) && /0\.9\.119/.test(get(A + 'PKGINFO')), r);
	const no = (what, rx, f) => { f(); const r = rel('check', G, 'main'); ok(what, r.r && rx.test(r.o), r); git('checkout', '-q', '--', '.'); git('clean', '-qfd', '-e', 'stage') };
	no('8. a change with no note is refused', /has no note/, () => put(A + 'www/play.js', get(A + 'www/play.js') + 'x\n'));
	no('9. so is one to the game kit, which is packed with it', /has no note/, () => put('lib/gamekit/gamekit.js', 'kit 2\n'));
	no('10. a note taken out (a revert) is refused: the version would go down', /would go down/, () => fs.unlinkSync(path.join(D, A, 'notes/a-second.md')));
	no('11. one note swapped for another, with a change, is refused', /has no note/, () => { fs.renameSync(path.join(D, A, 'notes/a-second.md'), path.join(D, A, 'notes/bb.md')); put(A + 'www/play.js', get(A + 'www/play.js') + 'x\n') });
	no('12. a note without its title, ', /first line/, () => put(A + 'notes/bad.md', 'no title\n'));
	no('13. one that raises something unknown, ', /names Quake/, () => put(A + 'notes/bad.md', '# T\nRaises: Quake\n'));
	no('14. and a base that differs between PKGINFO and play.js are refused', /the base is the same in both/, () => put(A + 'PKGINFO', get(A + 'PKGINFO').replace('119', '130')));
	no('14b. so is a page that joins Flashpoint\'s rooms by another base than Flashpoint\'s', /airfight\.js says 0\.40\.0 and Flashpoint 0\.39\.0/, () => put(A + 'www/airfight.js', get(A + 'www/airfight.js').replace('0.39', '0.40')));
	/* a branch from before the notes, which still raises the number by hand */
	put(A + 'PKGINFO', get(A + 'PKGINFO').replace('119', '120')); put(A + 'www/play.js', get(A + 'www/play.js').replace('0.9.119', '0.9.120')); r = rel('check', G, 'main');
	ok('15. the last number raised by hand is refused, saying what to do instead', r.r && /raised by hand \(0\.9\.119 to 0\.9\.120\)/.test(r.o), r);
	put(A + 'PKGINFO', get(A + 'PKGINFO').replace('0.9.120', '0.10.0')); put(A + 'www/play.js', get(A + 'www/play.js').replace('0.9.120', '0.10.0')); r = rel('check', G, 'main'); ok('15b. a bigger step of the base passes', !r.r && /0\.9\.121 -> 0\.10\.2/.test(r.o), r);
	put('docs/x.md', 'x'); git('checkout', '-q', '--', '.'); r = rel('check', G, 'main'); ok('16. a change to nothing that is shipped needs no note', !r.r, r);
	/* an app whose version is raised by hand (rudolf-rifthelm-maps) */
	const H = 'rudolf-rifthelm-maps', B = 'apps/' + H + '/'; put(B + 'PKGINFO', 'name = ' + H + '\nversion = 1.0.0\n'); put(B + 'www/a.webp', 'a'); r = rel('byhand', H, 'main'); ok('16b. a new app with its version by hand passes', !r.r && /a new app, 1\.0\.0/.test(r.o), r);
	git('add', B); git('commit', '-qm', 'maps', '--', B); git('branch', '-f', 'was'); put(B + 'www/a.webp', 'b'); r = rel('byhand', H, 'was'); const up = v => put(B + 'PKGINFO', 'name = ' + H + '\nversion = ' + v + '\n');
	ok('16c. its files changed with the version left as it was: refused', r.r && /raise the version in its PKGINFO \(1\.0\.0\)/.test(r.o), r); up('1.0.1'); r = rel('byhand', H, 'was'); ok('16d. with a higher one it passes', !r.r && /1\.0\.0 -> 1\.0\.1; 2 shipped/.test(r.o), r);
	up('0.9.0'); r = rel('byhand', H, 'was'); ok('16e. a lower one is refused; so is an app that counts its version from notes', r.r && /would go down/.test(r.o) && !!rel('byhand', G, 'was').r, r);
	r = spawnSync('python3', ['tools/release.py', 'version', G], {cwd: top, encoding: 'utf8'}); ok('17. this repository\'s own notes are well formed', r.status === 0 && /^Rifthelm \d+\.\d+\.\d+\nFlashpoint \d+\.\d+\.\d+$/.test(r.stdout.trim()), r.stderr);
} catch (e) { ok('no error', false, String(e && e.stack || e)) }
fs.rmSync(D, {recursive: true, force: true});
console.log((n - bad) + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
