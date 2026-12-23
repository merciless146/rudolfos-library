/* Rifthelm: Flashpoint 0.35.0's gates and walls in Bulwark, without a browser (docs/plan-flashpoint.md Part 4b, item 6's last; "The
   next items", entry 7): Corewatch Beacon's two gates and the wall's two weakest stretches as boxes the grid can lose and get back
   (fp-halls.js BREAKS, setBroken); the bots' ways round a standing gate and through a broken one; a giant battering the gate on its
   road, a Swellback's burst, the Hivewalker smashing through; the three steps of wear; the quartermaster's repairs (a residue a 50
   points), the bots' too; the meshes of each step, and the place's own leaving them out; the words.
     node tests/flashpoint_walls_t.js */
const path = require('path'), fs = require('fs'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const H = require(W + '/fp-halls.js'), B = require(W + '/fp-battle.js'), Bw = require(W + '/fp-bulwark.js'), Hv = require(W + '/fp-hallview.js'), STR = require(W + '/fp-strings.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const F = H.field('corewatch'), N = F.nav;
const make = o => B.make(Object.assign({seed: 1, mode: 'bulwark', field: 'corewatch', bots: true, squad: 1, quick: true, surge: false}, o));
const run = (S, secs) => { for (let i = 0; i < secs * 30 && !S.over; i++) B.step(S) };
/* a wave with nobody in it but what the test puts there (one Skitter kept far off and still, so the wave doesn't end) */
const bare = o => { const S = make(Object.assign({squad: 1, bots: false}, o)); run(S, 4); for (const u of S.units) if (u.rift) { u.state = 'dead'; u.goneAt = 0 } S.bw.queue = []; S.bw.seed = null;
	const me = S.units[0]; me.x = 20; me.z = 50; const k = Bw.spawnRift(S, 'skitter', S.api, {x: 25, z: 45, y: 0}); k.thinkAt = 1e9; k.pace = 0; return S };
const wall = (S, id) => S.bw.walls.find(w => w.id == id);

/* ---- the place ---- */
const ids = F.BREAKS.map(b => b.id + ':' + b.kind + ':' + b.hp).join();
ok('1. Corewatch Beacon has two gates (4,000 each, one on each side road) and two weak stretches of the wall either side of the sally port (6,000 each)', ids == 'gateL:gate:4000,gateR:gate:4000,wallL:stretch:6000,wallR:stretch:6000' && F.BREAKS.find(b => b.id == 'gateL').road == 'left' && F.BREAKS.find(b => b.id == 'gateR').road == 'right', ids);
ok('2. standing, a gate stops feet and sight; broken, they go through it; mended, it stops them again', !F.fits(-19, -4, 0) && !!F.blocked(-19, 1.6, -10, -19, 1.6, 5)
	&& (F.setBroken('gateL', true), F.fits(-19, -4, 0) && !F.blocked(-19, 1.6, -10, -19, 1.6, 5)) && (F.setBroken('gateL', false), !F.fits(-19, -4, 0)));
ok('3. a weak stretch: blockwork under the walkway, which stays (walked on) when it falls and leaves an opening 3.75 m high', !F.fits(-4.5, -4, 0) && F.fits(-4.5, -4, 4) && (F.setBroken('wallL', true), F.fits(-4.5, -4, 0) && F.fits(-4.5, -4, 4) && F.floorAt(-4.5, -4, 4.2) == 4) && (F.setBroken('wallL', false), !F.fits(-4.5, -4, 0)));
/* the ways: from outside the bunker gate to just inside it */
const inside = N.nodeAt(-19, -1, 0), out = N.nodeAt(-19, -10, 0), d0 = N.wayTo(inside)[out]; F.setBroken('gateL', true); const d1 = N.wayTo(inside)[out]; F.setBroken('gateL', false); const d2 = N.wayTo(inside)[out];
const walk = () => { let q = out, xs = []; const D = N.wayTo(inside); for (let i = 0; i < 400 && q != inside; i++) { const s = N.steer(N.x[q], N.z[q], N.y[q], inside); if (!s) break; q = N.nodeAt(s.x, s.z, s.y); xs.push([N.x[q], N.z[q]]) } return xs };
const round = walk();
ok('4. the ways: round by the sally port while the gate stands (twice as far), straight through once it falls, round again once mended', d0 < 1e8 && d1 < 12 && d0 > d1 * 2.5 && d2 == d0 && round.some(p => Math.abs(p[0]) < 2 && Math.abs(p[1] + 4) < 1.2) && round.every(p => !(p[0] > -24 && p[0] < -14 && p[1] > -4.7 && p[1] < -3.3)), {d0, d1, d2});

/* ---- the mission: whole walls, the shared place kept as each battle has it ---- */
let S = bare();
ok('5. a mission begins with the gates and the wall whole, each with its strength, unworn', S.bw.walls.length == 4 && S.bw.walls.every(w => w.hp == w.max && w.step == 0 && !w.broken) && wall(S, 'gateL').max == 4000 && wall(S, 'wallR').max == 6000);
Bw.breakWall(S, wall(S, 'gateR'), S.api); const T = make({squad: 1}); const fresh = F.BREAKS.find(b => b.id == 'gateR').broken; B.step(S); const back = F.BREAKS.find(b => b.id == 'gateR').broken;
ok('6. the place is shared by every battle made on it: a new one finds it whole, and each battle\'s step puts back what it has broken', fresh === false && back === true && T.bw.walls.every(w => !w.broken));

/* ---- a giant at the gate on its road ---- */
S = bare(); const ca = Bw.spawnRift(S, 'carapace', S.api, {x: -19, z: -24, y: 0}); ca.road = 'left'; const g = wall(S, 'gateL'), steps = [];
let at = null; for (let i = 0; i < 30 * 120 && !g.broken; i++) { B.step(S); if (!steps.length || steps[steps.length - 1] != g.step) steps.push(g.step); if (at == null && g.hp < g.max) at = [ca.x, ca.z] }
const said = S.radio.filter(r => r.side == 'A').map(r => r.key);
ok('7. a Carapace on the left road goes to the bunker gate while it stands and batters it, four times its blow on flesh (180 a blow)', at && Math.abs(at[0] + 19) < 6 && at[1] < -4.6 && at[1] > -9 && Bw.WALL.giant == 4 && said.includes('gatehit'), {at, said});
ok('8. the gate wears in three steps (at two thirds and a third) and, at nothing, breaks open: the radio says so', steps.join() == '0,1,2,3' && g.broken && g.hp == 0 && said.includes('gatedown') && S.bw.broke.length == 1 && S.bw.broke[0].how == 'giant', {steps, said});
ok('9. ...and the grid has it gone: feet and sight go through, and the giant goes on in by it', F.fits(-19, -4, 0) && !F.blocked(-19, 1.6, -10, -19, 1.6, 5) && (run(S, 25), ca.z > -2 || ca.state != 'alive'), {z: ca.z});
/* the other Riftborn: round by the sally port while the gate stands */
S = bare(); const sh = Bw.spawnRift(S, 'shardling', S.api, {x: -19, z: -14, y: 0}); sh.road = 'left'; sh.wp = 2; const path1 = []; for (let i = 0; i < 30 * 30 && sh.z < 0; i++) { B.step(S); path1.push([sh.x, sh.z]) }
ok('10. one of the rest on the left road, its gate standing: in by the sally port, never at the gate', sh.z >= 0 && path1.some(p => Math.abs(p[0]) < 2.5 && Math.abs(p[1] + 4) < 1.5) && !path1.some(p => p[0] > -24 && p[0] < -14 && p[1] > -5 && p[1] < -3), {z: sh.z, x: sh.x});
S = bare(); Bw.breakWall(S, wall(S, 'gateL'), S.api); const sh2 = Bw.spawnRift(S, 'shardling', S.api, {x: -19, z: -14, y: 0}); sh2.road = 'left'; sh2.wp = 2; const path2 = []; for (let i = 0; i < 30 * 30 && sh2.z < 0; i++) { B.step(S); path2.push([sh2.x, sh2.z]) }
ok('11. ...and through the gate once it is down', path2.some(p => p[0] > -24 && p[0] < -14 && Math.abs(p[1] + 4) < 1) && !path2.some(p => Math.abs(p[0]) < 2 && Math.abs(p[1] + 4) < 1.5), {z: sh2.z, x: sh2.x});

/* ---- bursts and the Hivewalker ---- */
S = bare(); const sw = Bw.spawnRift(S, 'swellback', S.api, {x: -4.5, z: -6.5, y: 0}), wl = wall(S, 'wallL'), wr = wall(S, 'wallR'); S.api.hurt(S, sw, 1e4, S.units[0].id, false, false, 'carbine');
const want = Bw.KINDS.swellback.burst.dmg * Bw.WALL.burst * (1 - 1.5 / 6 * 0.5);
ok('12. a Swellback bursting by the wall hurts the stretch within its reach (ten times its blast, less with distance), not what is out of reach', Math.abs(wl.max - wl.hp - want) < 1 && wr.hp == wr.max && wall(S, 'gateL').hp == 4000, {hp: wl.hp, want});
S = bare(); const hw = Bw.spawnRift(S, 'hivewalker', S.api, {x: 19, z: -16, y: 0}); hw.road = 'right'; hw.wp = 2; run(S, 18);
ok('13. the Hivewalker reaching a gate smashes through it at once, never slowed', wall(S, 'gateR').broken && S.bw.broke[0].how == 'walker' && S.radio.some(r => r.key == 'crash') && hw.z > 0, {z: hw.z, broke: S.bw.broke});

/* ---- the quartermaster's repairs ---- */
S = bare(); const u = S.units[0], gl = wall(S, 'gateL'); Bw.hurtWall(S, gl, 1500, S.api); Bw.breakWall(S, wall(S, 'gateR'), S.api); u.res = 500;
const list = Bw.repairs(S), noWave = !Bw.repair(S, u, 'gateL', S.api);
ok('14. the quartermaster lists what is hurt, a residue for each 50 points; nothing is mended during a wave', list.length == 2 && list.find(x => x.id == 'gateL').cost == 30 && list.find(x => x.id == 'gateR').cost == 80 && list.find(x => x.id == 'gateR').broken && noWave, list);
S.bw.phase = 'break'; const r1 = Bw.repair(S, u, 'gateL', S.api), after1 = u.res;
ok('15. between waves a worn gate is made whole for its price', r1 && gl.hp == 4000 && gl.step == 0 && after1 == 470 && u.bought.some(b => b.slot == 'repair'), {hp: gl.hp, res: u.res});
u.res = 40; u.x = 19; u.z = -4; u.y = 0; const gr = wall(S, 'gateR'), r2 = Bw.repair(S, u, 'gateR', S.api);
ok('16. with too little residue, as much as it pays for (40: 2,000 points); a broken gate stands again (the grid has it back), and whoever stood in it is put out on the beacon\'s side', r2 && gr.hp == 2000 && !gr.broken && gr.step == 1 && u.res == 0 && !F.fits(19, -4, 0) && u.z > -3.4 && F.fits(u.x, u.z, u.y), {hp: gr.hp, res: u.res, z: u.z});
ok('17. nothing more without residue, and nothing to mend once whole', !Bw.repair(S, u, 'gateR', S.api) && (u.res = 1e3, Bw.repair(S, u, 'gateR', S.api)) && !Bw.repair(S, u, 'gateR', S.api) && !Bw.repairs(S).length);
/* the squad's bots mend first, between waves */
S = make({squad: 3}); run(S, 4); for (const v of S.units) if (!v.rift) v.res = 300; Bw.breakWall(S, wall(S, 'gateL'), S.api); Bw.hurtWall(S, wall(S, 'wallR'), 3000, S.api); Bw.endWave(S, true, S.api);
ok('18. at a wave\'s end the radio says the gates and the wall can be mended, and the squad\'s bots mend them first (broken before worn)', S.radio.some(r => r.key == 'mend') && S.bw.walls.every(w => w.hp == w.max && !w.broken), S.bw.walls.map(w => w.hp));

/* ---- what they look like ---- */
const bad = [], sizes = []; for (const b of F.BREAKS) for (let k = 0; k < 4; k++) { const m = Hv.breakMesh(b, k); sizes.push(m.p.length / 3); if (!(m.p.length >= 9 && m.p.every(Number.isFinite))) bad.push(b.id + k) }
ok('19. each gate and stretch drawn in each step of wear and broken, every mesh sound; worn differs from whole, broken is low', !bad.length && (() => { const g0 = Hv.breakMesh(F.BREAKS[0], 0), g3 = Hv.breakMesh(F.BREAKS[0], 3), w2 = Hv.breakMesh(F.BREAKS[2], 2); let top = 0; for (let i = 1; i < g3.p.length; i += 3) top = Math.max(top, g3.p[i]); return top < 1.5 && w2.p.length != Hv.breakMesh(F.BREAKS[2], 0).p.length && g0.p.length > 300 })(), {bad, sizes});
const v0 = Hv.build(F, {lite: true, far: true}).reduce((a, p) => a + p.mesh.p.length, 0); F.setBroken('gateL', true); F.setBroken('wallR', true); const v1 = Hv.build(F, {lite: true, far: true}).reduce((a, p) => a + p.mesh.p.length, 0); F.setBroken('gateL', false); F.setBroken('wallR', false);
ok('20. the place\'s own meshes leave them out (drawn by themselves), so the field is drawn the same whether they stand or not', v0 == v1 && v0 > 0, {v0, v1});
/* ---- the words ---- */
const words = ['Bunker gate', 'Tower gate', 'Patched wall, bunker side', 'Patched wall, tower side', '{w}: broken', '{w}: {p}%', 'Repair: {w}', 'broken', '{h} of {m}', 'A Carapace is battering a gate!', 'A gate is down: they can come through it.', 'The wall is breached: they can come through it.', 'The Hivewalker has smashed a gate!', 'The gates and the wall can be repaired at the quartermaster.', 'A gate is battered {d}', 'A gate gives way {d}', 'The wall gives way {d}'];
const src = ['fp-game.js', 'fp-hud.js', 'fp-halls.js'].map(f => fs.readFileSync(path.join(W, f), 'utf8')).join('\n');
ok('21. their words in all nine languages, and used', words.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l]) && src.includes("'" + k + "'")), words.filter(k => !STR[k] || !src.includes("'" + k + "'")));
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
