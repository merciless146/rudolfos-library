/* Rifthelm: Flashpoint 0.8.0's voices, bash and first-person arms, without a browser (docs/plan-flashpoint.md Part 2b, items
   2, 3, 5 and 8): each people's voice (its pitch measured in what is rendered), pain in four sets, three deaths, calls in each
   people's tongue, never the same take twice in a row; who says what in a battle (the shield a tone, the armour a voice, man
   down, the cannon taken, rounds low); the bash (its reach, its arc, cover, the rest between two, bots); the arms at the grips
   and the dirt on them.
     node tests/flashpoint_voice_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const Vo = require(W + '/fp-voice.js'), B = require(W + '/fp-battle.js'), Bd = require(W + '/fp-body.js'), Mo = require(W + '/fp-models.js'), Fd = require(W + '/fp-field.js'), Vw = require(W + '/fp-view.js'), St = require(W + '/fp-strings.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const PEOPLE = ['light', 'balanced', 'heavy'], SETS = Object.keys(Vo.SETS).concat(Vo.CALLS);
const rms = d => Math.sqrt(d.reduce((a, x) => a + x * x, 0) / d.length), secs = r => r.data.length / r.rate;
/* ---- the throat ---- */
let bad = []; for (const p of PEOPLE) for (const s of SETS) Vo.takes(p, s).forEach((_, i) => { const r = Vo.render(p, s, i); let pk = 0; for (const x of r.data) { if (!Number.isFinite(x)) pk = 99; pk = Math.max(pk, Math.abs(x)) } if (pk > 1 || pk < 0.4 || rms(r.data) < 0.05 || Math.abs(r.data[0]) > 0.01 || Math.abs(r.data[r.data.length - 1]) > 0.01 || secs(r) > 2) bad.push([p, s, i, pk]) });
ok('1. every take of every people is made, heard, never clipped, and starts and ends in silence', !bad.length, bad.slice(0, 5));
ok('2. the same take is the same every time', (() => { const a = Vo.render('light', 'death', 1).data, b = Vo.render('light', 'death', 1).data; return a.length == b.length && a.every((x, i) => x === b[i]) })());
ok('3. the sets: pain in four of three takes or more each, three deaths, efforts and calls of two or more', Vo.PAINS.length == 4 && Vo.PAINS.every(s => Vo.takes('balanced', s).length >= 3) && Vo.takes('heavy', 'death').length == 3 && ['jump', 'land', 'bash'].every(s => Vo.takes('light', s).length >= 2) && PEOPLE.every(p => Vo.CALLS.every(c => Vo.takes(p, c).length >= 2)));
/* the pitch in a cry's middle, by autocorrelation */
const pitch = r => { const o = Math.floor(r.data.length * 0.3), q = r.data.map((_, i, a) => { let s = 0; for (let j = -12; j <= 12; j++) s += a[i + j] || 0; return s }), n = 700, lo = Math.floor(r.rate / 700), hi = Math.ceil(r.rate / 55), c = []; for (let l = 0; l <= hi; l++) { let s = 0, e = 1e-9, g = 1e-9; for (let i = o; i < o + n; i++) { s += q[i] * q[i + l]; e += q[i] * q[i]; g += q[i + l] * q[i + l] } c[l] = s / Math.sqrt(e * g) }
	const m = Math.max(...c.slice(lo + 1, hi)); for (let l = lo + 1; l < hi; l++) if (c[l] > 0.9 * m && c[l] >= c[l - 1] && c[l] >= c[l + 1]) return r.rate / l; return 0 };
const f = PEOPLE.map(p => Vo.PAINS.slice(1).map(s => pitch(Vo.render(p, s, 0))).reduce((a, x) => a + x, 0) / 3);
ok('4. each people a voice of its own: the light-built well above the balanced, the heavy-built well below (measured in the sound)', f[0] > f[1] * 1.3 && f[2] < f[1] * 0.75, f.map(Math.round));
const len = p => Vo.PAINS.map(s => Vo.takes(p, s).reduce((a, _, i) => a + secs(Vo.render(p, s, i)), 0) / 3);
ok('5. worse hurt, longer and higher: each set longer than the last; the light-built quicker, the heavy-built slower', PEOPLE.every(p => len(p).every((x, i, a) => !i || x > a[i - 1])) && len('light')[2] < len('balanced')[2] && len('heavy')[2] > len('balanced')[2], PEOPLE.map(len));
const tongues = PEOPLE.map(p => Vo.WORDS.mandown[p][0]); ok('6. the calls are in each people\'s own tongue', new Set(tongues).size == 3, tongues);
/* ---- never the same twice in a row ---- */
let twice = 0, seen = new Set(); { const pk = Vo.picker(Fd.rng(5)); let l = -1; for (let i = 0; i < 300; i++) { const n = pk('balanced', 'pain1'); if (n == l) twice++; l = n; seen.add(n) } }
ok('7. never the same take twice in a row, and all of them used', twice == 0 && seen.size == 3, {twice, seen: [...seen]});
ok('8. the set by the armour left: above 75%, 50 to 75, 25 to 50, below 25', [0.9, 0.6, 0.4, 0.1].map(Vo.painSet).join() == Vo.PAINS.join() && Vo.painSet(0.75) == 'pain1' && Vo.painSet(0.25) == 'pain3');
/* ---- who says what ---- */
const stage = (seed, o) => { const S = B.make(Object.assign({seed: seed || 1}, o)); for (const u of S.units) { u.goalAt = 1e9; u.aimAt = 1e9; u.goal = null; u.cd = 1e9; u.x = u.side == 'A' ? 80 + u.i * 4 : -80 - u.i * 4; u.z = 110 * (u.side == 'A' ? 1 : -1); u.y = Fd.groundAt(u.x, u.z) } return S };
const put = (u, x, z, yaw) => { u.x = x; u.z = z; u.y = Fd.groundAt(x, z); if (yaw != null) u.yaw = yaw };
{ const S = stage(2), me = B.player(S), D = Vo.director(Fd.rng(1)), a = S.units[0], foe = S.units[8]; put(me, 0, 80); put(a, 4, 80); put(foe, 0, 60);
	const hit = (u, loss, left) => D.on(S, {type: 'struck', id: u.id, by: 'B0', loss, left}, me);
	const sh = hit(me, 0, 1), gr = hit(me, 10, 0.9), again = hit(me, 10, 0.8), worse = hit(me, 30, 0.4), other = hit(a, 20, 0.6);
	ok('9. a hit the shield takes is the suit\'s tone, not a voice; (0.19.3, the owner, 2026-12-19) one on the armour no cry at all', sh.length == 1 && sh[0].tone == 'shield' && !sh[0].set && gr.length == 0 && other.length == 0, {sh, gr, other});
	ok('10. nor a worse one: the cries are for going down', again.length == 0 && worse.length == 0, {again, worse});
	put(S.units[2], 80, -100); ok('11. one far off isn\'t heard', hit(S.units[2], 0, 1).length == 0);
	a.state = 'downed'; const md = D.on(S, {type: 'down', id: a.id, by: 'B0', term: false}, me), call = md.find(q => q.set == 'mandown');
	ok('12. an ally downed cries out, and the nearest one up calls it over the radio, captioned with the name', md[0].set == 'pain3' && call && call.id == me.id && call.radio && call.text == 'Man down! {n}!' && call.v.n == a.name, md);
	ok('13. ...but not again within eight seconds; a terminated one only dies', (() => { S.t += 3; put(S.units[3], 2, 82); const b = S.units[3]; b.state = 'downed'; const q = D.on(S, {type: 'down', id: b.id, by: 'B0', term: false}, me); S.t += 9; b.state = 'dead'; const r = D.on(S, {type: 'down', id: b.id, by: 'B0', term: true}, me); return !q.some(x => x.set == 'mandown') && r.length == 1 && r[0].set == 'death' })());
	S.t += 5; const tk = D.on(S, {type: 'ring', held: 'A'}, me), lost = D.on(S, {type: 'ring', held: 'B'}, me); ok('14. the cannon taken by one\'s own side is called by one of them, not by the enemy', tk.length == 1 && tk[0].set == 'taken' && tk[0].radio && lost.length == 0, tk);
	S.t += 5; const am = me.ammo[me.weapon]; const full = D.tick(S, me).length; am.mag = 5; am.res = 0; const low = D.tick(S, me); S.t += 5; const still = D.tick(S, me).length; am.res = 90; D.tick(S, me); am.res = 0; S.t += 5; const anew = D.tick(S, me).length;
	ok('15. rounds low: called once, and again only after they were filled', full == 0 && low.length == 1 && low[0].set == 'ammo' && low[0].text == 'I need ammo!' && still == 0 && anew == 1, {full, low, still, anew});
	me.suit = Object.assign({}, me.suit, {size: 'heavy'}); S.t += 5; me.state = 'downed'; const hv = D.on(S, {type: 'down', id: me.id, by: 'B0', term: false}, me); me.state = 'alive'; ok('16. a heavy frame\'s wearer is heard through the suit (going down)', hv[0] && hv[0].suit === true && hit(S.units[4], 0, 1).length == 0, hv) }
/* the battle's own events drive it */
{ const S = stage(3), me = B.player(S), foe = S.units[8]; put(me, 0, 80, Math.PI); put(foe, 0, 70); me.hp = 100; const ev = () => S.events.filter(e => e.type == 'struck');
	S.bolts.push({side: 'B', x0: 0, y0: 1, z0: 70, x1: 0, y1: 1, z1: 80, t0: -1, dur: 0, target: me.id, head: false, from: foe.id, dmg: 12}); B.step(S, {yaw: Math.PI, pitch: 0}); const a = ev()[0];
	me.sh = 0; S.bolts.push({side: 'B', x0: 0, y0: 1, z0: 70, x1: 0, y1: 1, z1: 80, t0: -1, dur: 0, target: me.id, head: false, from: foe.id, dmg: 12}); B.step(S, {yaw: Math.PI, pitch: 0}); const b = ev()[1];
	ok('17. the battle tells what each hit did: nothing past the shield, then the armour lost and the share left', a && a.loss == 0 && b && Math.abs(b.loss - 12) < 1e-6 && Math.abs(b.left - 0.88) < 1e-6, {a, b}) }
/* ---- the bash ---- */
const BA = B.BASH, duel = (d, turn, o) => { const S = stage(4), me = B.player(S), e = S.units[8]; put(me, 0, 80, Math.PI); put(e, Math.sin(Math.PI + (turn || 0)) * d, 80 + Math.cos(Math.PI + (turn || 0)) * d, 0); e.sh = 0; e.hurtAt = S.t; Object.assign(e, o); B.step(S, {yaw: Math.PI, pitch: 0, bash: true}); const at0 = e.hp; while (S.t - me.bashAt < 0.3) B.step(S, {yaw: Math.PI, pitch: 0}); return {S, me, e, at0, pushed: Math.hypot(e.x, e.z - 80) - d} };
{ const a = duel(1.5); ok('18. a bash lands after a moment, for its damage, and pushes back', a.at0 == 100 && Math.abs(a.e.hp - (100 - BA.dmg)) < 1e-6 && a.pushed > 0.05 && a.S.events.some(e => e.type == 'bashed' && e.id == a.e.id), {hp: a.e.hp, pushed: a.pushed});
	ok('19. ...not past its reach, nor behind', duel(BA.reach + 0.4).e.hp == 100 && duel(1.5, Math.PI).e.hp == 100);
	const k = duel(1.5, 0, {hp: 30}); ok('20. one it kills falls downed, revivable', k.e.state == 'downed');
	const S = stage(5), me = B.player(S); put(me, 0, 80, Math.PI); let n = 0, shots = 0; for (let i = 0; i < 30 * 3; i++) { B.step(S, {yaw: Math.PI, pitch: 0, bash: true, fire: i < 10}); } n = S.events.filter(e => e.type == 'bash').length; shots = S.events.filter(e => e.type == 'shot').length;
	ok('21. a rest between two; the weapon can\'t fire until it\'s back in both hands', n == Math.ceil(3 / BA.every) && shots == 0, {n, shots});
	let bb = 0, through = 0; for (const seed of [1, 2]) { const T = B.make({seed, bots: true}); let q = 0; for (let i = 0; i < 30 * 420 && !T.over; i++) { B.step(T); for (const e of T.events) if (e.n > q) { q = e.n; if (e.type == 'bash') bb++; if (e.type == 'bashed') { const u = B.byId(T, e.by), v = B.byId(T, e.id); if (Math.hypot(u.x - v.x, u.z - v.z) > BA.reach + 0.5) through++ } } } }
	ok('22. bots bash who comes to arm\'s length, and never anyone farther', bb > 2 && through == 0, {bb, through}) }
{ const sw = [0, 0.05, 0.15, 0.3, 0.5, 2].map(Bd.swing); ok('23. its swing: drawn back, through as it lands, and over in half a second', sw[0] == 0 && sw[1] < 0 && Math.abs(sw[2] - 1) < 1e-9 && sw[3] > 0 && sw[3] < 1 && sw[4] == 0 && sw[5] == 0, sw);
	const u = {yaw: 0, pitch: 0, vx: 0, vz: 0, walk: 0, state: 'alive', onGround: true, i: 0}, K = Bd.skel('balanced', 'medium'), g = a => { const p = Bd.pose(Object.assign({}, u, {bashAt: a}), {}, K, Mo.GUNS.carbine, {}, 5, 0).gun; return p.rot.slice(6) }; const rest = g(-9), mid = g(4.85); ok('24. seen from outside: the weapon swung across the body', rest[2] > 0.95 && mid[2] < 0.5 && mid[0] < -0.7, {rest, mid}) }
/* ---- first-person arms ---- */
const cols = {field: '#9fcbe8', second: '#5a1420', visor: '#ffcc66'}, sound = m => m && m.p.length > 0 && m.p.length % 9 == 0 && m.p.every(Number.isFinite) && m.c.length == m.p.length / 3 * 4;
let bads = []; for (const b of PEOPLE) for (const s of ['light', 'medium', 'heavy']) { const A = Bd.arms({build: b, size: s, cols, seed: 2}); for (const k of ['laL', 'laR', 'uaL', 'uaR']) if (!sound(A[k])) bads.push([b, s, k]) }
ok('25. the arms of every people and frame are built', !bads.length, bads);
{ const items = []; const R = {software: false, upload() {}, frame(F) { items.length = 0; items.push(...F.items) }}, V = Vw.create(R, {cols: {A: cols, B: {field: '#884422', second: '#222222', visor: '#ffffff'}}}), S = stage(6), me = B.player(S); put(me, 0, 80, Math.PI);
	const app = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]], look = (ads, o) => { Object.assign(me, o); me.raise = ads; const C = Vw.frame(V, S, me, {yaw: Math.PI, pitch: 0.1, ads, side: 1, fp: true, kick: 0}, {}); const it = n => items.find(i => i.id.startsWith('a:') && i.id.endsWith(n)), gun = items.find(i => i.id.startsWith('gun:') && Math.hypot(i.pos[0] - C.p[0], i.pos[1] - C.p[1], i.pos[2] - C.p[2]) < 2); return {C, it, gun} };
	const hand = q => { const K = Bd.skel(me.build, 'medium'), h = app(q.rot, [0, -K.la, 0]); return [q.pos[0] + h[0], q.pos[1] + h[1], q.pos[2] + h[2]] }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), at = (gun, v) => { const x = app(gun.rot, v); return [gun.pos[0] + x[0], gun.pos[1] + x[1], gun.pos[2] + x[2]] };
	let w = 0; for (const [id, b] of [['carbine', 'light'], ['pistol', 'balanced'], ['carbine', 'heavy']]) for (const ads of [0, 0.5, 1]) { const v = look(ads, {weapon: id, build: b}), short = Mo.GUNS[id].mz < 0.3; w = Math.max(w, far(hand(v.it('laR')), at(v.gun, [0, -0.05, -0.02])), far(hand(v.it('laL')), at(v.gun, short ? [-0.02, -0.075, 0] : [0, -0.045, Math.min(0.34, Mo.GUNS[id].mz * 0.55)]))) }
	ok('26. in first person both hands are on the weapon, from the hip to the eye, whatever the people and the weapon: within 1 cm', w < 0.01, w);
	me.dirt = 0.5; look(0, {weapon: 'carbine', build: 'balanced'}); for (let i = 0; i < 3; i++) look(0); ok('27. dirt gathers on the arms and the weapon in hand', items.some(i => /^a:.*(mud|snow|dust|ash)2/.test(i.id)) && items.some(i => /^gun:carbine.*:(mud|snow|dust|ash)2$/.test(i.id)), items.filter(i => /^(a|gun):/.test(i.id)).map(i => i.id)) }
{ const g = Mo.GUNS.carbine.mesh, dk = n => { const m = Bd.soil(g, 'snow', n, 0.56); let s = 0; for (let i = 0; i < m.c.length; i += 4) if (m.c[i] > 0.45) s++; return s }, n = [0, 1, 2, 3].map(dk), lit = Bd.soil(g, 'snow', 3, 0.56), same = g.c.every((x, i) => g.c[i - i % 4 + 3] > 0.1 ? lit.c[i] == x : true);
	ok('28. from spatters to a coat, and what is lit stays clean', n[0] < n[1] && n[1] < n[2] && n[2] < n[3] && same, n) }
ok('29. the calls\' captions and the bash, in all nine languages', ['I need ammo!', 'Man down! {n}!', 'Bash', 'X: bash · L: lamp · N: night vision', 'LB: bash · D-pad up: lamp, down: night vision'].every(k => St[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => St[k][l])));
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
