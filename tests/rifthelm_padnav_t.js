/* Rifthelm's menus by controller (docs/plan-rifthelm-prologue.md, Part 2; padnav.js), its pure parts and its words, in Node:
     node tests/rifthelm_padnav_t.js */
const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const N = require(path.join(DIR, 'padnav.js')), I = require(path.join(DIR, 'i18n.js')), Tw = require(path.join(DIR, 'travelwords.js'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 1500) : '')) } };
const b = (l, t, w, h) => ({l, t, r: l + w, b: t + h});
{
	/* three columns of four */
	const G = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) G.push(b(x * 110, y * 50, 100, 40));
	const go = (i, d) => { const L = G.filter((_, j) => j != i), k = N.next(G[i], L, d); return k < 0 ? -1 : G.indexOf(L[k]) };
	ok('1. in a grid, each way to the next one that way, and nowhere at its edge', go(4, 'left') == 3 && go(4, 'right') == 5 && go(4, 'up') == 1 && go(4, 'down') == 7 && go(0, 'left') == -1 && go(0, 'up') == -1 && go(11, 'right') == -1 && go(11, 'down') == -1);
	const reach = new Set([0]), q = [0]; while (q.length) { const i = q.pop(); for (const d of ['up', 'down', 'left', 'right']) { const j = go(i, d); if (j >= 0 && !reach.has(j)) { reach.add(j); q.push(j) } } } ok('2. every one of them can be reached', reach.size == 12, [...reach]);
}
{
	/* a wide row over two small buttons at its right end, and one far below in line */
	const row = b(0, 0, 800, 40), L = [b(700, 60, 80, 40), b(0, 400, 800, 40)]; ok('3. down goes to what is next below, though it is at the side, not to what lies far below in line', N.next(row, L, 'down') == 0);
	ok('4. left and right keep to the row: what is lower is not to the right', N.next(b(0, 0, 100, 40), [b(200, 100, 100, 40)], 'right') == -1 && N.next(b(0, 0, 100, 40), [b(200, 100, 100, 40), b(400, 10, 60, 20)], 'right') == 1);
	ok('5. a tall panel beside a list: right to its button level with the row, though further off than none', N.next(b(0, 300, 400, 30), [b(420, 100, 80, 40), b(420, 290, 80, 40)], 'right') == 1);
}
{
	const w = (on, x, y) => N.wayOf(i => i === on, [x || 0, y || 0]); ok('6. the D-pad or the left stick well over; a stick a little off its middle is nothing', w(12) == 'up' && w(13) == 'down' && w(14) == 'left' && w(15) == 'right' && w(-1, 0.9, 0.3) == 'right' && w(-1, -0.2, -0.8) == 'up' && w(-1, 0.4, 0.5) === null && w(-1) === null);
	ok('7. a number held: by one, then ten, a hundred, a thousand; never under nothing; an empty field counts from nothing', [0, 11, 12, 24, 36, 90].map(N.stride).join() == '1,1,10,100,1000,1000' && N.nudge('5', -10) == 0 && N.nudge('', 1) == 1 && N.nudge('2.5', 1) == 3.5 && N.nudge('8', 10, 0, 12) == 12);
}
{
	const langs = I.LANGS.slice(1).map(l => l[0]), script = {ru: /[а-яё]/i, zh: /[\u4e00-\u9fff]/, ja: /[\u3040-\u30ff\u4e00-\u9fff]/, ko: /[\uac00-\ud7af]/}, holes = s => (s.match(/\{\w+\}/g) || []).sort().join(), bad = [];
	const mine = ['Left stick: move; to an edge: pan', 'Right stick: magnify', 'One finger: move; to an edge: pan', 'Two fingers: magnify', 'STOW', 'A: observe', 'Tap to observe', 'A: identify', 'Tap to identify', 'hold {k}'], long = Object.keys(Tw.WORDS).find(k => /^Gamepad: the camera button/.test(k));
	for (const [k, by] of [...Object.entries(N.WORDS), ...[...mine, long].map(k => [k, Tw.WORDS[k]])]) for (const l of langs) if (!by || !by[l] || holes(by[l]) != holes(k) || script[l] && !script[l].test(by[l])) bad.push(l + ': ' + k);
	ok('8. what is said of it, in all nine languages', langs.length == 8 && Object.keys(N.WORDS).length == 7 && !bad.length, bad);
	const src = fs.readFileSync(path.join(DIR, 'padnav.js'), 'utf8'), play = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8'); const none = [...src.matchAll(/T\('([^']+)'\)/g)].map(m => m[1]).filter(k => !N.WORDS[k]); ok('9. no line asked for that is not there; and play.js asks for the telescope\'s', !none.length && [...mine, long].every(k => play.includes("'" + k + "'")), none);
}
/* the star map's stars (Part 4): from any to any other that is on the screen, by the way it mostly is, without going round for ever */
{
	let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, S = Array.from({length: 90}, () => ({x: rnd() * 1280, y: rnd() * 720})); let most = 0; const lost = [];
	for (let a = 0; a < 90; a += 3) for (let z = 1; z < 90; z += 4) { let at = a, n = 0; while (at != z && n++ < 60) { const dx = S[z].x - S[at].x, dy = S[z].y - S[at].y, w = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up', L = S.filter((_, i) => i != at), k = N.toward(S[at], L, w); if (k < 0) break; at = S.indexOf(L[k]) } if (at != z) lost.push([a, z]); most = Math.max(most, n) }
	ok('10. on the star map the D-pad reaches every star in view', !lost.length && most < 40, [lost.length, most, lost.slice(0, 5)]);
	const c = {x: 0, y: 0}; ok('11. the nearest that way, one straight ahead before one off to a side, and none where there is none', N.toward(c, [{x: 50, y: 40}, {x: 70, y: 0}], 'right') == 1 && N.toward(c, [{x: 50, y: 60}], 'right') == -1 && N.toward(c, [{x: 1, y: 0}], 'right') == -1 && N.toward(c, [{x: -20, y: 3}], 'left') == 0);
}
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
