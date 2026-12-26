/* Rifthelm: a pilot's own drydock (colonies.js FAC.drydock, withDrydock; plan Part 8; the owner, 2026-12-25).
     node tests/rifthelm_drydockbuild_t.js */
const D0 = '../apps/rudolf-rifthelm/www/', Co = require(D0 + 'colonies.js'), G = require(D0 + 'galaxy.js'), F = require(D0 + 'factions.js'), T = require(D0 + 'travel.js'), Sc = require(D0 + 'scene.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' - ' + JSON.stringify(x))) };
const star = G.starsNear(150, 20, 10, 8).find(s => G.system(s).planets.length >= 3), world = Co.portWorld(star), other = G.system(star).planets.find(p => p.name != world).name;
const col = (port, stage, extra) => Object.assign({id: star.id, star: {id: star.id, name: star.name, at: [star.x, star.y, star.z]}, sponsor: null, independent: true, port, world, stage, need: {Iron: 100}, got: stage == 'done' ? {Iron: 100} : {}, builds: [], points: {t2: 1, t3: 0}, opens: 10}, extra || {});
const P0 = c => ({colonies: [c], cargo: {}, cost: {}, rep: {}, wallet: {}}), tons = g => Object.values(g).reduce((a, b) => a + b, 0), Fd = Co.FAC.drydock;
ok('1. the Drydock is a colony facility: in orbit, tier 2, 4,000 t', Fd && Fd.name == 'Drydock' && Fd.where == 'orbit' && Fd.tier == 2 && Fd.t == 4000 && Fd.drydock);
/* on an existing starport */
const c1 = col('station', 'done'), ck1 = Co.canBuild(c1, star, 'drydock', world, 'orbit');
ok('2. a colony whose port in space stands may order one, by the port (at its world, nowhere else), for a tier 2 point and 4,000 t of goods', ck1.ok && tons(ck1.goods) == 4000 && ck1.cost.t2 == 1 && Co.spaceBody(c1) == world && !Co.canBuild(c1, star, 'drydock', other, 'orbit').ok && /stands by the port/.test(Co.canBuild(c1, star, 'drydock', other, 'orbit').why), ck1);
ok('3. without the point it waits ("build a tier 1 facility first")', /tier 2 point/.test(Co.canBuild(col('station', 'done', {points: {t2: 0, t3: 0}}), star, 'drydock', world, 'orbit').why));
const used0 = Co.used(c1, world, 'orbit'), r1 = Co.startBuild(c1, star, 'drydock', world, 'orbit', 20), again = Co.canBuild(c1, star, 'drydock', world, 'orbit');
ok('4. ordered: a build of its own, taking none of the world\'s orbital slots; a second is refused while it is being built', r1.ok && r1.build.fac == 'drydock' && Co.used(c1, world, 'orbit') == used0 && !again.ok && /being built already/.test(again.why) && !Co.hasDrydock(c1) && !Co.portOf(P0(c1), star, 30).drydock, [r1.ok, again]);
{ const P = P0(c1); P.cargo = Object.assign({}, r1.build.need); const d = Co.deliverBuilds(P, c1, 25), port = Co.portOf(P, star, 30);
	ok('5. its goods delivered, it is built: the colony has its drydock, its port says so, and the scene gives a pilot\'s own port its drydock then (and not before)', d.done.length == 1 && Co.hasDrydock(c1) && port && port.drydock === true && port.colony && Sc.drydockBy(0, true, port.drydock) && !Sc.drydockBy(5e9, true, false) && /has its drydock/.test(Co.canBuild(c1, star, 'drydock', world, 'orbit').why), [d.done.length, port]) }
/* never without a port in space */
const g1 = col('soutpost', 'done'), gk = Co.canBuild(g1, star, 'drydock', world, 'orbit');
ok('6. a colony whose only port is on the ground cannot have one ("no port in space")', !gk.ok && /no port in space/.test(gk.why) && Co.spaceBody(g1) == null && !Co.canWithDrydock(col('soutpost', 'building')).ok && /on the ground/.test(Co.canWithDrydock(col('soutpost', 'building')).why), gk);
{ const g2 = col('soutpost', 'done'); g2.builds.push({id: 'b1-aport', fac: 'aport', body: other, where: 'orbit', need: {}, got: {}, done: true, finished: 12});
	const k2 = Co.canBuild(g2, star, 'drydock', other, 'orbit'), k3 = Co.canBuild(g2, star, 'drydock', world, 'orbit');
	ok('7. ...until it has built an asteroid port: then by that port, at its world', Co.spaceBody(g2) == other && k2.ok && !k3.ok, [k2, k3]) }
ok('8. nor before the port is finished, as a facility ("Finish the primary port first")', /Finish the primary port first/.test(Co.canBuild(col('station', 'building'), star, 'drydock', world, 'orbit').why));
/* alongside the port, in its first construction */
for (const stage of ['claimed', 'building']) { const c = col('station', stage), need0 = tons(c.need), k = Co.canWithDrydock(c), r = Co.withDrydock(c), twice = Co.withDrydock(c);
	ok('9. alongside the port (' + stage + '): the drydock is added to the port\'s own order, 4,000 t more of the same kinds of goods as any facility, once', k.ok && r.ok && tons(c.need) == need0 + 4000 && c.dry == 'with' && !twice.ok && /already/.test(twice.why) && !Co.hasDrydock(c), [k, tons(c.need)]) }
{ const c = col('station', 'building'); Co.withDrydock(c); const P = P0(c); P.cargo = Object.assign({}, c.need); const half = Object.assign({}, c.need); P.cargo = {Iron: 100}; Co.deliver(P, c, 40); const mid = c.stage; P.cargo = half; Co.deliver(P, c, 41);
	const port = Co.portOf(P, star, 50), k = Co.canBuild(c, star, 'drydock', world, 'orbit');
	ok('10. the port is not finished until the drydock\'s goods are in too; then both open together: the port has its drydock from its first day, and no second can be ordered', mid == 'building' && c.stage == 'done' && c.dry == 'built' && Co.hasDrydock(c) && port && port.drydock === true && !k.ok && /has its drydock/.test(k.why), [mid, c.stage, c.dry, port && port.drydock]) }
ok('11. once the port stands, "alongside" is over: the drydock is ordered as a facility', !Co.canWithDrydock(col('station', 'done')).ok && /as a facility/.test(Co.canWithDrydock(col('station', 'done')).why));
{ const c = col('station', 'done'), P = P0(c), port = Co.portOf(P, star, 30);
	ok('12. a pilot\'s port without one says so, and gets none in the scene however many people the system has; a power\'s port goes by the head count as before', port && port.drydock === false && !Sc.drydockBy(1e9, !!port.colony, !!port.drydock) && Sc.drydockBy(1e9, false, false) && !Sc.drydockBy(1000, false, false)) }
{ const c = col('station', 'done'); c.builds.push({id: 'b1-drydock', fac: 'drydock', body: world, where: 'orbit', need: {}, got: {}, done: true, finished: 12}); const back = JSON.parse(JSON.stringify(c)), c2 = col('station', 'done', {dry: 'built'}), back2 = JSON.parse(JSON.stringify(c2));
	ok('13. a save keeps it, either way it was built', Co.hasDrydock(back) && Co.hasDrydock(back2)) }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
