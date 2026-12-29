/* Rifthelm's particles (docs/plan-rifthelm-ultra-worlds.md, Part 7 item 4), in node: particles.js (exhaust, sparks, the
   dust near a station and the ice in a ring), where a hull's engines are (meshes.js engines), and their switch (ultra.js).
     node tests/rifthelm_particles_t.js */
const path = require('path'), fs = require('fs');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Pa = require(path.join(DIR, 'particles.js')), Me = require(path.join(DIR, 'meshes.js')), Sh = require(path.join(DIR, 'ships.js')), Ux = require(path.join(DIR, 'ultra.js')), St = require(path.join(DIR, 'settings.js')), I = require(path.join(DIR, 'i18n.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const B = {r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1]}, cam = (p, f) => ({p, f: f || [0, 0, 1], k: 1 / Math.tan(35 * Math.PI / 180)});
try {
	/* where the engines are */
	const hulls = Sh.ships().concat(Sh.precursors()), eng = hulls.map(h => ({id: h.id, L: h.length, e: Me.engines(Me.ship(h.length, 'high', h))}));
	const bad = eng.filter(x => !x.e.length || x.e.length > 6 || x.e.some(e => e.p[2] > 0 || e.p[2] < -x.L * 0.55 || !(e.r > 0) || e.r > x.L * 0.5 || Math.abs(e.p[0]) > x.L));
	ok('1. every hull\'s engines are found from its own model: one to six places, at its stern, none wider than the ship', hulls.length >= 40 && !bad.length, bad.slice(0, 4));
	const w = Me.engines(Me.ship(20, 'high')), two = eng.filter(x => x.e.length == 2);
	ok('2. the plain wedge has its two, a pair either side of the keel; so have the twin-engined hulls (but those with one above the other)', w.length == 2 && Math.abs(w[0].p[0] + w[1].p[0]) < 1e-6 && Math.abs(w[0].p[0]) > 1 && two.length > 5 && two.filter(x => Math.abs(x.e[0].p[0] + x.e[1].p[0]) < x.L * 0.02).length >= two.length * 0.8, {w, odd: two.filter(x => Math.abs(x.e[0].p[0] + x.e[1].p[0]) >= x.L * 0.02).map(x => x.id)});
	ok('3. the same hull gives the same engines at Low detail as at High, and a model with no nozzle panel has none', hulls.slice(0, 12).every(h => JSON.stringify(Me.engines(Me.ship(h.length, 'low', h))) == JSON.stringify(Me.engines(Me.ship(h.length, 'high', h)))) && Me.engines(Me.rock(5, 3, 'rocky')).length == 0);
	/* exhaust */
	const S = thr => ({id: 'a', p: [1e11, 5e10, -3e9], v: [300, 0, 40], B, engines: w, thr});
	let PS = Pa.create(7); let made = 0; for (let i = 0; i < 60; i++) { made += Pa.exhaust(PS, S(1), 1 / 60); Pa.step(PS, 1 / 60) }
	const exp = Pa.PART.exhaust.rate * 2;
	ok('4. a ship at full thrust makes its particles at the set rate for each engine, however the second is cut into frames', Math.abs(made - exp) <= 1, {made, exp});
	let PS2 = Pa.create(7), made2 = 0; for (let i = 0; i < 12; i++) { made2 += Pa.exhaust(PS2, S(1), 1 / 12); Pa.step(PS2, 1 / 12) }
	let PS3 = Pa.create(7), half = 0, none = 0; for (let i = 0; i < 60; i++) { half += Pa.exhaust(PS3, S(0.5), 1 / 60); none += Pa.exhaust(PS3, Object.assign(S(0), {id: 'b'}), 1 / 60) + Pa.exhaust(PS3, Object.assign(S(1), {id: 'c', engines: []}), 1 / 60) }
	ok('5. the same at 12 frames a second; half as many at half thrust; none at rest, and none from a hull without engines', Math.abs(made2 - exp) <= 1 && Math.abs(half - exp / 2) <= 1 && none == 0, {made2, half, none});
	const born = Pa.create(3); Pa.exhaust(born, S(1), 0.5);
	const rel = born.list.map(p => [p.p[0] - 1e11, p.p[1] - 5e10, p.p[2] + 3e9, p.v[0] - 300, p.v[1], p.v[2] - 40]);
	ok('6. each starts at a nozzle (behind the ship, to one side or the other) and flies off astern of it, faster than the ship leaves it by a few metres a second', rel.length > 20 && rel.every(q => q[5] < -2 && q[5] > -40 && Math.abs(q[3]) < 1 && Math.abs(q[4]) < 1) && rel.some(q => q[0] > 1) && rel.some(q => q[0] < -1), rel.slice(0, 3));
	const one = Pa.create(5); Pa.exhaust(one, S(1), 0.1); const p0 = one.list[0], l0 = Pa.look(p0); const t0 = p0.t; Pa.step(one, p0.life * 0.6 - t0); const l1 = Pa.look(p0);
	ok('7. exhaust widens, turns bluer and fades as it ages, and is gone within about a second', l1[0] > l0[0] * 1.5 && l1[4] < l0[4] * 0.5 && l1[1] < l0[1] && l1[3] == 1 && Pa.PART.exhaust.life[1] <= 1.2, {l0, l1});
	Pa.step(one, 2); ok('8. when its life is over a particle is gone', one.list.length == 0);
	/* the budget */
	const many = Pa.create(1); for (let i = 0; i < 40; i++) Pa.burst(many, {p: [0, 0, 0], r: 40});
	ok('9. never more than the budget: the oldest go first', many.list.length == Pa.PART.max && Pa.PART.max <= 1000);
	/* sparks */
	const sp = Pa.create(9), n1 = Pa.burst(sp, {p: [10, 20, 30], v: [100, 0, 0], r: 3}), small = Pa.burst(Pa.create(9), {p: [0, 0, 0], r: 0.5}), big = Pa.burst(Pa.create(9), {p: [0, 0, 0], r: 400});
	const dirs = sp.list.map(p => [p.v[0] - 100, p.v[1], p.v[2]]), mean = [0, 1, 2].map(i => dirs.reduce((a, d) => a + d[i], 0) / dirs.length), sp0 = Pa.look(sp.list[0]); Pa.step(sp, 0.3);
	ok('10. a blast throws sparks every way from where it was, moving on with what blew up; a bigger blast throws more, within limits', n1 >= 8 && small == Pa.PART.spark.min && big == Pa.PART.spark.max && Math.hypot(...mean) < 3 && dirs.every(d => Math.hypot(...d) > 0.3) && sp.list.every(p => Math.abs(p.p[0] - 10 - 30) < 12), {n1, mean});
	const sp1 = Pa.look(sp.list[0]);
	ok('11. a spark starts yellow-white and cools towards red as it burns out', sp0[1] == 1 && sp0[2] > 0.7 && sp1[2] < sp0[2] && sp1[3] < sp0[3] && sp1[4] <= sp0[4], {sp0, sp1});
	/* into the renderer's lamps */
	const L = []; const near = Pa.create(2); Pa.burst(near, {p: [0, 0, 50], r: 2}); const nL = Pa.lamps(near, cam([0, 0, 0]), L, false), behind = []; Pa.lamps(near, cam([0, 0, 0], [0, 0, -1]), behind, false);
	const dimL = []; Pa.lamps(near, cam([0, 0, 0]), dimL, true); const farL = []; Pa.lamps(near, cam([0, 0, -30000]), farL, false);
	ok('12. they are given to the renderer as running lights: none behind the camera, far ones fainter (never a bright dot), sparks at half strength with Reduce flashing', nL > 5 && L.every(x => x.pos && x.radius > 0 && x.col.length == 3 && x.alpha > 0 && x.min == Pa.MIN && x.what == 'spark') && behind.length == 0
		&& Math.abs(dimL[0].alpha - L[0].alpha / 2) < 1e-9 && farL.every(x => x.alpha < 0.05), {nL, far: farL.length});
	/* motes */
	const st = [5e10, 0, 0], c1 = cam([5e10 + 300, 40, -20]), a1 = [], a2 = []; Pa.motes('dust', st, c1, 1, 0, false, a1); Pa.motes('dust', st, c1, 1, 99, false, a2);
	ok('13. dust near a station: the same motes in the same places every time, whatever the clock says', a1.length > 5 && a1.length < 80 && JSON.stringify(a1) == JSON.stringify(a2), a1.length);
	const moved = []; Pa.motes('dust', st, cam([5e10 + 300 + 6, 40, -20]), 1, 0, false, moved);
	const key = x => x.pos.map(v => v.toFixed(3)).join(), s1 = new Set(a1.map(key)), same = moved.filter(x => s1.has(key(x))).length;
	ok('14. they hang where they are: six metres on, nearly all the same motes are still there, in the same places', same >= Math.min(a1.length, moved.length) * 0.8, {same, a: a1.length, b: moved.length});
	const st2 = [5e10 + 1234.5, 777, -90], shifted = []; Pa.motes('dust', st2, cam([st2[0] + 300, st2[1] + 40, st2[2] - 20]), 1, 0, false, shifted);
	ok('15. and they stay with the station: where it has moved to, the same motes about it', shifted.length == a1.length && shifted.every((x, i) => Math.abs((x.pos[0] - st2[0]) - (a1[i].pos[0] - st[0])) < 1e-3 && Math.abs(x.alpha - a1[i].alpha) < 1e-9));
	const thin = [], gone = []; Pa.motes('dust', st, c1, 0.3, 0, false, thin); Pa.motes('dust', st, c1, 0, 0, false, gone);
	ok('16. fewer and fainter further from the station, none far off (all of it close, none past 3 km from its hull)', thin.length < a1.length && gone.length == 0 && Pa.dustNear(100, 400) == 1 && Pa.dustNear(400 + 1500, 400) == 0.5 && Pa.dustNear(5000, 400) == 0, {thin: thin.length});
	const all = a1.every(x => Math.hypot(x.pos[0] - c1.p[0], x.pos[1] - c1.p[1], x.pos[2] - c1.p[2]) < Pa.PART.dust.cell * 2.5 && x.pos[2] - c1.p[2] > 0);
	ok('17. all within reach of the camera and ahead of it, faint, and smaller than a hand', all && a1.every(x => x.alpha <= Pa.PART.dust.alpha && x.radius <= 0.16 && x.what == 'dust'));
	const ring = [0, 0, 0], c2 = cam([150000, 30, 12]), i0 = [], i1 = [], ic = [], ic2 = [], gr = []; Pa.motes('ice', ring, c2, 1, 0, false, i0); Pa.motes('ice', ring, c2, 1, 1.3, false, i1); Pa.motes('ice', ring, c2, 1, 0, true, ic); Pa.motes('ice', ring, c2, 1, 1.3, true, ic2); Pa.motes('grit', ring, c2, 1, 0, false, gr);
	const sum = l => l.reduce((a, x) => a + x.alpha, 0);
	ok('18. ice in a ring glints: its motes change in brightness with time; with Reduce flashing they hold steady', ic.length > 10 && JSON.stringify(ic) == JSON.stringify(ic2) && Math.abs(sum(i0) - sum(i1)) > 0.01 && sum(ic) > sum(i0), {n: ic.length, a: sum(i0), b: sum(i1), calm: sum(ic)});
	ok('19. ice is brighter and colder than a stone ring\'s grit, which does not glint', ic[0].col[2] > ic[0].col[0] && gr.length > 5 && gr[0].col[0] > gr[0].col[2] && Pa.PART.ice.alpha > Pa.PART.grit.alpha && gr.every(x => x.what == 'grit'));
	/* the switch */
	const U = {quality: 'ultra', fx: Ux.DEFAULTS()}, on = Ux.post(U, {flash: false, motion: false}, {}), off = Ux.post({quality: 'ultra', fx: Object.assign(Ux.DEFAULTS(), {particles: false})}, {flash: false, motion: false}, {});
	const mo = Ux.post(U, {flash: false, motion: true}, {}), fl = Ux.post(U, {flash: true, motion: false}, {});
	ok('20. Particles is one of Ultra\'s switches, on to begin with; off, there are none; nothing at High', Ux.FX.includes('particles') && St.DEFAULTS().graphics.fx.particles === true && on.particles && on.motes && !on.dim && off.particles === false && off.motes === false && Ux.post({quality: 'high', fx: Ux.DEFAULTS()}, {}, {}) === null && St.sanitise({graphics: {fx: {particles: false}}}).graphics.fx.particles === false);
	ok('21. Reduce motion: no dust or ice streaming past (exhaust and sparks stay); Reduce flashing: sparks dimmer and no glinting', mo.particles && mo.motes === false && fl.particles && fl.motes && fl.dim === true, {mo, fl});
	const codes = I.LANGS.slice(1).map(l => l[0]);
	ok('22. "Particles" in all nine languages', Ux.LABEL.particles == 'Particles' && codes.every(c => Ux.WORDS.Particles[c] && Ux.WORDS.Particles[c].trim()));
	const PLAY = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8');
	ok('23. the game makes them only at Ultra with the switch on, moves them by its own clock, and the page loads the file', /if \(upost && upost\.particles\) particles\(cam, CB, upost, inCz\);/.test(PLAY) && /game\.t - \(PS\.at == null \? game\.t : PS\.at\)/.test(PLAY) && /<script src="particles\.js"><\/script>/.test(fs.readFileSync(path.join(DIR, 'index.html'), 'utf8')));
} catch (e) { N++; console.log('FAIL threw: ' + (e.stack || e)) }
/* (the owner, 2026-12-29: "emitting thrust particles from in front of the engines instead of just behind them") */
{
	const B = {r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1]}, eng = [{p: [0.4, 0, -6], r: 0.6}, {p: [-0.4, 0, -6], r: 0.6}], dt = 1 / 30;
	/* flown as the game flies it: what there is moves, then the new is made where the ship is; counted as it is drawn */
	const fly = (acc, thr, secs, v0) => { const PS = Pa.create(5); let p = [0, 0, 0], v = [0, 0, v0 == null ? 300 : v0], ahead = 0, tot = 0, made = 0, madeSlow = 0;
		for (let i = 0; i < secs / dt; i++) { const t = i * dt, a = acc(t); v = [0, 0, v[2] + a * dt]; p = [0, 0, p[2] + v[2] * dt]; Pa.step(PS, dt); const n = Pa.exhaust(PS, {id: 's', p, v, B, engines: eng, thr: thr(t)}, dt); made += n; if (a < -2) madeSlow += n;
			for (const q of PS.list) { tot++; if (q.p[2] - p[2] > -6) ahead++ } }
		return {ahead, tot, made, madeSlow} };
	const steady = fly(() => 0, () => 0.6, 4), up = fly(() => 25, () => 1, 4), slow = fly(t => t > 1 ? -40 : 0, t => t > 1 ? 0.3 : 0.6, 4), back = fly(() => 0, () => -0.5, 2, -40), gentle = fly(t => -1, () => 0.5, 3);
	ok('X1. at 300 m/s and 30 frames a second, holding speed or speeding up, none of a ship\'s exhaust is ever drawn ahead of its nozzles', steady.tot > 500 && steady.ahead == 0 && up.tot > 500 && up.ahead == 0, [steady, up]);
	ok('X2. a ship that slows hard is not overtaken by its exhaust, and its engines give none while it slows; one that only eases off still does', slow.ahead == 0 && slow.made > 20 && slow.madeSlow == 0 && gentle.made > 20 && gentle.ahead == 0, [slow, gentle]);
	ok('X3. a throttle in reverse gives no exhaust from the main engines', back.made == 0 && back.tot == 0, back);
	/* behind(): only that ship's, only what is not behind its own nozzle */
	const PS = Pa.create(2); PS.list.push({kind: 'exhaust', id: 'a', z: -6, p: [0, 0, -5], v: [0, 0, 0], t: 0, life: 1}, {kind: 'exhaust', id: 'a', z: -6, p: [0, 0, -7], v: [0, 0, 0], t: 0, life: 1}, {kind: 'exhaust', id: 'b', z: -6, p: [0, 0, -5], v: [0, 0, 0], t: 0, life: 1}, {kind: 'spark', p: [0, 0, 3], v: [0, 0, 0], t: 0, life: 1});
	const gone = Pa.behind(PS, {id: 'a', p: [0, 0, 0], B});
	ok('X4. behind() takes a ship\'s own exhaust that is not behind the nozzle it came from, and nothing else', gone == 1 && PS.list.length == 3 && PS.list.filter(q => q.id == 'a').length == 1 && PS.list.some(q => q.id == 'b') && PS.list.some(q => q.kind == 'spark'), PS.list.map(q => [q.kind, q.id, q.p[2]]));
}
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
