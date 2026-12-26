/* Rifthelm: Flashpoint, what a battle tells for its sounds, without a browser (docs/plan-flashpoint-stage-d.md Part D10, item 1): a
   grenade thrown is heard where it lands, and not as it rolls; a launcher's as before; a guest's own step tells of its throw and
   leaves the landing to the host.
     node tests/flashpoint_sounds_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const B = require(W + '/fp-battle.js'), Nt = require(W + '/fp-net.js');
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
/* one soldier throws, the rest far off; what was told, and each landing's height over what is under it */
function thrown(o, pitch) { const S = B.make(Object.assign({seed: 3, bots: false}, o)), me = B.player(S), F0 = S.F;
	for (const u of S.units) { u.phase = 0; if (u != me) { u.state = 'dead'; u.respawn = 1e9 } } me.state = 'alive'; me.nades = 2; for (let i = 0; i < 30; i++) B.step(S, {yaw: me.yaw, pitch: 0});
	const n0 = S.seq, yaw = me.yaw; B.step(S, {yaw, pitch, nade: true}); for (let i = 0; i < 30 * 5; i++) B.step(S, {yaw, pitch});
	const E = S.events.filter(e => e.n > n0), L = E.filter(e => e.type == 'bounce'); return {S, E, L, thrown: E.filter(e => e.type == 'throw').length, boom: E.findIndex(e => e.type == 'boom'), last: E.lastIndexOf(L[L.length - 1]), up: L.map(e => +(e.y - F0.topAt(e.x, e.z)).toFixed(2)), me} }
const a = thrown({}, 0.3);
ok('1. a grenade thrown: told as it leaves the hand, and as it strikes the ground, softer each time, before it goes off', a.thrown == 1 && a.L.length >= 1 && a.L.length <= 5 && a.L.every((e, i) => e.by == a.me.id && !e.w && e.v > 0.1 && e.v <= 1 && (!i || e.v < a.L[i - 1].v)) && a.boom > a.last, {L: a.L, boom: a.boom});
ok('2. ...each landing at the ground\'s height', a.up.length && a.up.every(h => h > -0.1 && h < 0.6), a.up);
const c = thrown({mode: 'tdm', field: 'shafts', walls: true}, 0.1);
ok('3. indoors, on a hall\'s floor, the same', !!c.S.F.CLOSE && c.thrown == 1 && c.L.length >= 1 && c.L.length <= 6 && c.boom > c.last, {close: !!c.S.F.CLOSE, L: c.L});
{ const S = B.make({seed: 3, bots: false}), me = B.player(S); S.ghost = true; me.phase = 0; me.nades = 2; for (let i = 0; i < 60; i++) B.stepPlayer(S, me, {yaw: me.yaw, pitch: 0.2, nade: i == 5}); const t = S.events.map(e => e.type);
	ok('4. a guest\'s own step tells of the throw and never of a landing, which it takes from the host', t.includes('throw') && !t.includes('bounce') && Nt.MINE.has('throw') && !Nt.MINE.has('bounce'), t) }
console.log(`\n${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
