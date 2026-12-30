/* Rifthelm: the Core's story, Act I (apps/rudolf-rifthelm/www/echoes.js; docs/plan-rifthelm-core.md, M6.4), in node: the
   Marshals, the Steward's words, the lodestones read, the near side's place and wing, both ways of ending it, the act
   played through as shipped, and the save at every step.
     node tests/rifthelm_echoes_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const G = req('galaxy.js'), F = req('factions.js'), T = req('travel.js'), R = req('reputation.js'), Sy = req('story.js'), A = req('echoes.js'), Ar = req('artifacts.js'), X = req('explore.js'), St = req('sites.js'), E = req('economy.js'), Nv = req('navicons.js'), Sc = req('scene.js'); req('vaults.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const anch = {cls: 'trefoil', anchorage: true}, maw = {cls: 'trefoil', anchorage: true, maw: true}, heart = G.lookup('R:heart');
const lode = n => [...Array(n)].map((_, i) => ({k: 'lodestone', s: 'x|' + i, n: 'L'}));
const pilot = o => R.newPlayer(o || 'major9');
const same = me => JSON.stringify(Sy.clean(JSON.parse(JSON.stringify(Sy.pack(me.story))))) == JSON.stringify(me.story);
try {
	ok('1. as shipped the story is open, past Act I', Sy.STORY.open === true && Sy.STORY.built >= 2);
	Sy.STORY.built = 1;   /* (this act alone, as it was first shipped: Act II is rifthelm_vaults_t.js) */
	/* ---- the Marshals ---- */
	const me = pilot(); me.artifacts = [];
	ok('2. the Marshals\' desk is at the Rift\'s Maw only, and is not the Steward', A.marshals(me, maw).present && !A.marshals(me, anch).present && !A.marshals(me, {cls: 'halo'}).present && !A.steward(me, maw).present);
	const q = A.ask(me, maw, 200);
	ok('3. asked, they begin "A voice in the dock" for a pilot with no lodestone (once); it is kept', q.length == 1 && q[0].id == 'voice' && q[0].what == 'began' && A.marshals(me, maw).asked && !A.ask(me, maw, 200).length && me.story.a == 1 && same(me), q);
	const w = A.where(me, heart, 200), site = w.vault && G.inRealm('rift', () => St.sitesAt(w.vault.star, 0, {})).find(x => x.id == w.vault.site);
	ok('4. they name the nearest Precursor vault still shut, and the nearest anchorage: a real site, marked as found', w.vault && site && site.kind == 'precursor' && St.vaultCache(site).lodestone && w.haven && T.portFor(w.haven.star, 200).anchorage && w.lines.length == 2 && X.found(me, w.vault.star.id, w.vault.site), w);
	X.siteMark(me, w.vault.star, site, St.BITS.VAULT, false, 200); const w2 = A.nextVault(me, heart);
	ok('5. its vault opened, the next one is named; on this side of the Maw none is', w2 && w2.site != w.vault.site && w2.d >= w.vault.d && A.nextVault(me, G.HEART) === null, w2);
	/* ---- the Steward ---- */
	Sy.docked(me, anch, 201); const s0 = A.steward(me, anch);
	ok('6. without a lodestone it is silent, and says nothing', s0.state == 'silent' && !s0.read && !s0.seeks && !A.said(me).now.length && !A.read(me, anch, 201).length);
	me.artifacts = [{k: 'relic', s: 'r', n: '1', v: 5}].concat(lode(2)); const h = Sy.hear(me, anch, 202), s1 = A.steward(me, anch), v = A.said(me);
	ok('7. with one it is heard: it says what it is and what it wants, and can be handed a lodestone', h.some(x => x.id == 'bearings' && x.what == 'began') && s1.read && s1.lodestones == 2 && v.now.length == 3 && /I am the Steward/.test(v.now.join()) && /Bring me three/.test(v.now.join()) && !v.before.length, [h, v]);
	const r1 = A.read(me, anch, 203), v1 = A.said(me), pl = Sy.places().vaults;
	ok('8. one handed over: that one goes, nothing else does; it points to the first vault, and the journal has its name', r1.length == 1 && r1[0].n == 1 && me.artifacts.length == 2 && me.artifacts[0].k == 'relic' && v1.now.length == 1 && v1.now[0].includes(pl[0].name) && v1.before.length == 3 && Sy.journal(me).learned.some(l => l.includes(pl[0].name)) && !Sy.journal(me).learned.some(l => l.includes(pl[1].name)) && same(me), [r1, v1]);
	/* ---- the near side ---- */
	const r2 = A.read(me, anch, 204), star = X.starById(me.story.n), port = T.portFor(star, 204), j = Sy.journal(me).current.find(c => c.id == 'nearside');
	ok('9. the second begins "On the near side", at a port of the Hearth outside the Core; the words and the journal name it, and it can be steered for', r2.some(x => x.id == 'nearside' && x.what == 'began') && port && port.owner && F.byId(port.owner).cluster == 'cluster1' && !port.contested && G.regionAt(star.x, star.y, star.z).name != 'Core' && A.said(me).now[0].includes(star.name) && j.text.includes(star.name) && Sy.target(me).star == star.id && same(me), [r2, me.story.n, j]);
	ok('10. with none left it says where to look', !A.read(me, anch, 204).length && A.steward(me, anch).seeks === true);
	{ const own = F.majors().filter(m => m.cluster == 'cluster1'), t0 = Date.now(), ed = own.map(m => A.edge(m, 204)), ms = Date.now() - t0;
		ok('11. each power of the Hearth has its edge: its own port, nearer the Core than its capital, found quickly', ed.length == 6 && ed.every((e, i) => { const s = X.starById(e.id), p = T.portFor(s, 204); return p && p.owner == own[i].id && !p.capital && e.m < Math.hypot(own[i].star.x, own[i].star.y, own[i].star.z) }) && ms < 4000, [ed, ms]);
		const foe = pilot(), first = A.place(foe, 204); foe.rep[first.owner] = -900; const other = A.place(foe, 204); foe.rep = Object.fromEntries(own.map(m => [m.id, -900])); const none = A.place(foe, 204);
		const wanted = pilot(); wanted.bounties[F.byId(first.owner).currency.code] = 10;
		ok('12. not at a port that would refuse the pilot (hostile, or a bounty), unless they all would', other.owner != first.owner && A.place(wanted, 204).owner != first.owner && none.id == first.id, [first, other, none]) }
	{ const kept = me.story.n; A.settle(me, 260); const lost = {story: Object.assign(Sy.fresh(), {a: 1, m: {nearside: 1}, n: '0,0,0/1#99999'}), rep: me.rep, bounties: {}}; A.settle(lost, 260);
		ok('13. the place is kept once chosen; one that is no place any more is chosen again', me.story.n == kept && T.portFor(X.starById(lost.story.n), 260), lost.story.n) }
	{ const sc = Sc.build(star, {day: 204, port: port.cls, portWorld: port.world, portField: port.field}), bodies = sc.bodies.filter(b => b.kind == 'planet').map(b => ({pos: b.pos, hold: b.radius + Sc.lockAlt(b)})), V = Sc.v, p = A.spot(sc.station.c, bodies, star.id);
		ok('14. the wing holds clear of every world\'s hold and of the port, the same place each time; cruise drops out by it', bodies.every(b => V.len(V.sub(b.pos, p)) > b.hold) && V.len(V.sub(sc.station.c, p)) > 90000 && !Sc.massLocked(sc, p) && JSON.stringify(p) == JSON.stringify(A.spot(sc.station.c, bodies, star.id)) && Sc.dropRange({kind: 'riftwing'}) < A.ACT.spring, [V.len(V.sub(sc.station.c, p))]) }
	{ const c = A.crew(() => 0.4); ok('15. three Riftborn, M, S and S, each three times its hull', c.length == 3 && c.map(n => n.ship.size).join() == 'M,S,S' && c.every(n => n.role == 'riftborn' && n.ship.rift && n.ai == 'attack')) }
	const hb = A.harbour(me, star.id, port);
	ok('16. the harbour office is at that system\'s ports only', hb.present && hb.warn && !A.harbour(me, 'heart', port).present && !A.harbour(me, star.id, null).present && !A.harbour(me, star.id, {owner: null}).present);
	/* both ways */
	const copy = () => JSON.parse(JSON.stringify(me)), a = copy(), b = copy(), owner = port.owner, code = F.byId(owner).currency.code;
	const fa = A.settled(a, 'fight', 205), fb = A.settled(b, 'warn', 205);
	ok('17. beaten: done, paid in that power\'s coin, and its standing rises by two missions\' worth', fa.events.some(x => x.id == 'nearside' && x.what == 'done') && a.story.f.near == 1 && fa.paid.code == code && Math.abs((a.wallet[code] || 0) - (me.wallet[code] || 0) - A.ACT.pay * E.rate(code, 205)) < 2 && a.rep[owner] - me.rep[owner] == 60 && /^The /.test(fa.line) && !/…|the The/.test(fa.line) && same(a), fa);
	ok('18. warned: done, by one mission\'s worth, unpaid', fb.events.some(x => x.what == 'done') && b.story.f.near == 2 && fb.paid === null && JSON.stringify(b.wallet) == JSON.stringify(me.wallet) && b.rep[owner] - me.rep[owner] == 30 && same(b), fb);
	ok('19. once only; the office remembers which it was, and the journal too', !A.settled(a, 'fight', 206).line && !A.settled(b, 'nonsense', 206).line && !A.harbour(a, star.id, port).warn && A.harbour(a, star.id, port).line != A.harbour(b, star.id, port).line && Sy.journal(a).learned.some(l => /You destroyed the wing at/.test(l) && l.includes(star.name)) && Sy.journal(b).learned.some(l => /You warned the port at/.test(l)));
	/* ---- the act's end ---- */
	a.artifacts = lode(2); const r3 = A.read(a, anch, 210), je = Sy.journal(a);
	ok('20. the third read ends the act: the three vaults named, the Steward at work, nothing of Act II begun, and the journal says why', r3.some(x => x.id == 'bearings' && x.what == 'done') && a.story.a == 1 && !a.story.m.crowd && !a.story.f.chart && Sy.waiting(a) && je.act == 1 && !je.current.length && /still being made/.test(je.wait) && pl.every(x => A.said(a).now[0].includes(x.name)) && A.said(a).now.length == 1 && A.said(a).before.length == 5 && A.steward(a, anch).busy, [r3, je]);
	ok('21. a lodestone more than three is not taken', a.artifacts.length == 1 && !A.steward(a, anch).read && !A.read(a, anch, 211).length && a.artifacts.length == 1);
	b.artifacts = lode(1); const c3 = copy(); c3.artifacts = lode(1); A.read(c3, anch, 210);
	ok('22. all three read before the near side is seen to: that mission still waits, and the act is not over', c3.story.m.nearside == 1 && !Sy.waiting(c3) && Sy.journal(c3).current.length == 1 && Sy.journal(c3).wait === null);
	{ Sy.STORY.built = 2; const on = copy(); Object.assign(on, {story: JSON.parse(JSON.stringify(a.story))}); const r = Sy.docked(on, {cls: 'halo'}, 300); Sy.STORY.built = 1;
		ok('23. once Act II is built, a pilot who has finished goes straight on at the next dock', r.some(x => x.id == 'crowd' && x.what == 'began') && on.story.f.chart == 1, r) }
	ok('24. the save stays small', JSON.stringify(Sy.pack(a.story)).length < 200 && JSON.stringify(Sy.pack(c3.story)).length < 200 && Sy.clean({a: 1, n: '<b>'}).n === undefined, JSON.stringify(Sy.pack(a.story)));
	/* ---- three at once, and every origin ---- */
	{ const bad = []; for (const m of F.majors()) { const p = pilot(m.id); p.artifacts = lode(3); Sy.docked(p, anch, 200); Sy.hear(p, anch, 200); for (let i = 0; i < 3; i++) A.read(p, anch, 200); const line = [A.said(p).before.concat(A.said(p).now), Sy.journal(p).current.map(c => c.text), Sy.journal(p).learned]; const f = A.settled(p, 'fight', 200); line.push(f.line, Sy.journal(p).learned); const t = JSON.stringify(line); if (!f.line || !Sy.waiting(p) || p.artifacts.length || /…|undefined|null|[Tt]he [Tt]he |\{\w+\}/.test(t)) bad.push([m.id, t]) }
		ok('25. played through by a pilot of each of the twelve powers, three lodestones at one dock: every line whole', !bad.length, bad) }
	{ req('vaults.js'); req('tide.js'); req('ending.js'); const src = require('fs').readFileSync(path.join(DIR, 'echoes.js'), 'utf8') + require('fs').readFileSync(path.join(DIR, 'port.js'), 'utf8') + require('fs').readFileSync(path.join(DIR, 'play.js'), 'utf8'), keys = [...new Set([...src.matchAll(/'(story\.[a-z0-9.]*[a-z0-9])'/gi)].map(m => m[1]))].filter(k => !/\.js$/.test(k)), miss = keys.filter(k => Sy.TEXT[k] == null && !Object.keys(Sy.TEXT).some(x => x.startsWith(k)));
		ok('26. every key the act uses has its words', keys.length > 25 && !miss.length, miss) }
	ok('27. the wing has a sign of its own among the navigation targets', Nv.about({kind: 'riftwing'}).group == 'event' && Nv.about({kind: 'riftwing'}).words.join() == 'Riftborn wing');
} catch (e) { N++; console.log('FAIL (threw) ' + (e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
