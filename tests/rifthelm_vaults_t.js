/* Rifthelm: the Core's story, Act II (apps/rudolf-rifthelm/www/vaults.js; docs/plan-rifthelm-core.md, M6.5), in node: the
   Steward's chart, the vaults' sites, the anchorages that wake, the patrons, the rival and every way a bearing can go, the act
   played through as shipped, and the save at every step.
     node tests/rifthelm_vaults_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const G = req('galaxy.js'), F = req('factions.js'), T = req('travel.js'), R = req('reputation.js'), Sy = req('story.js'), A = req('echoes.js'), V = req('vaults.js'), X = req('explore.js'), St = req('sites.js'), L = req('landing.js'), E = req('economy.js'), Nv = req('navicons.js'), Sc = req('scene.js'), Kc = req('core.js'), En = req('encounters.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const anch = {cls: 'trefoil', anchorage: true}, pl = Sy.places(), v = pl.vaults, D = 300;
const lode = n => [...Array(n)].map((_, i) => ({k: 'lodestone', s: 'x|' + i, n: 'L'}));
const copy = o => JSON.parse(JSON.stringify(o));
const sound = me => JSON.stringify(Sy.clean(copy(Sy.pack(me.story)))) == JSON.stringify(me.story);
const whole = s => !/…|undefined|null|NaN|[Tt]he [Tt]he |\{\w+\}/.test(typeof s == 'string' ? s : JSON.stringify(s, (k, x) => x === null ? undefined : x));
/* a pilot who has just had the third lodestone read */
const pilot = o => { const me = R.newPlayer(o || 'major9'); me.artifacts = lode(3); Sy.docked(me, anch, 200); Sy.hear(me, anch, 200); for (let i = 0; i < 3; i++) A.read(me, anch, 200); A.settled(me, 'warn', 200); return me };
/* and one who has opened the first vault */
const second = o => { const me = pilot(o); V.arrived(me, v[0].star, D); V.opened(me, v[0].star, V.site(0).id, D); return me };
const told = (who, o) => { const me = second(o); if (who == 'syndicate') me.lawful = -60; const r = V.choose(me, who, D); return Object.assign(me, {r}) };
try {
	/* ---- through the crowd ---- */
	const me = pilot();
	ok('1. as shipped the third lodestone read begins Act II: "Through the crowd", the first vault named and to steer for', Sy.STORY.built === 3 && me.story.a == 2 && me.story.m.crowd == 1 && Sy.target(me).star == v[0].star && !Sy.waiting(me) && sound(me), me.story);
	Sy.STORY.built = 2;   /* (this act by itself from here on: Act III, which begins with the second bearing, is rifthelm_tide_t.js's) */
	ok('2. the Steward says so, with its chart; what it said before is kept', V.said(me).now.length == 2 && /Three stones/.test(V.said(me).now[0]) && V.said(me).now[1].includes(v[0].name) && /half as often/.test(V.said(me).now[1]) && V.said(me).before.length == 5 && whole(V.said(me)), V.said(me));
	{ const s = X.starById(v[1].star), out = F.majors()[0].star, none = R.newPlayer('major9'), pack = copy(me); Kc.buy(pack, Kc.packNear([s.x, s.y, s.z]), D);
		ok('3. the chart halves misjumps everywhere in the Core, and nowhere else; with a chart pack too, half of that quarter', Kc.misjumpK(me, s) == 0.5 && Kc.misjumpK(none, s) == 1 && Kc.misjumpK(me, out) == 1 && Kc.misjumpK(pack, s) == 0.125 && Math.abs(T.misjumpChance(s, Kc.misjumpK(me, s)) - T.misjumpChance(s) / 2) < 1e-12) }
	/* ---- the vaults' sites ---- */
	const s3 = [0, 1, 2].map(k => V.site(k));
	ok('4. each vault is a Precursor site of its own, on a world that can be landed on, on its ruin\'s world', s3.every((x, k) => { const p = G.system(X.starById(v[k].star)).planets.flatMap(q => [q, ...(q.moons || [])]).find(q => q.name == x.world); return x.kind == 'precursor' && x.world == v[k].world && x.id != v[k].site && L.landable(p).ok && x.radius <= St.SITES.share * St.worldR(p) + 1e-6 && x.radius >= 250 }), s3);
	ok('5. its layout keeps the sites\' own rules, with pylons, a sealed vault and a lodestone in it', s3.every(x => { const Lo = St.layout(x); return !St.check(Lo).length && Lo.wardens.length >= 2 && St.sealed(x, Lo, 0).sealed && St.vaultCache(x).lodestone }), s3.map(x => St.check(St.layout(x))));
	ok('6. it stands clear of the ruin and of every port the system could have; no site of the galaxy\'s moved or was added', s3.every((x, k) => { const s = X.starById(v[k].star), p = G.system(s).planets.flatMap(q => [q, ...(q.moons || [])]).find(q => q.name == x.world), o = St.sitesAt(s, 0, {}); return o.every(y => y.id != x.id && (y.world != x.world || Math.acos(Math.min(1, y.dir.reduce((t, c, i) => t + c * x.dir[i], 0))) * St.worldR(p) > y.radius + x.radius + 5000)) && o.some(y => y.id == v[k].site) }));
	ok('7. it is there only for a pilot the story has brought to it, and only in its system', V.sites(me, v[0].star).length == 1 && !V.sites(me, v[1].star).length && !V.sites(me, 'heart').length && !V.sites(R.newPlayer('major9'), v[0].star).length && !V.sites({}, v[0].star).length);
	const a1 = V.arrived(me, v[0].star, D);
	ok('8. the system reached: "The first vault" begins, the site is marked, the Steward calls and names its world; only once', a1.some(x => x.id == 'crowd' && x.what == 'done') && a1.some(x => x.id == 'vault1' && x.what == 'began') && X.found(me, v[0].star, s3[0].id) && V.call(me, 'vault1', 'began').includes(s3[0].world) && !V.arrived(me, v[0].star, D).length && sound(me), a1);
	/* ---- opened: anchorages wake ---- */
	const stars = pl.anchorages.flat().map(id => X.starById(id)), before = stars.map(s => JSON.stringify(T.portsAt(s, D)));
	ok('9. another site\'s vault is nothing to the story', V.opened(me, v[0].star, v[0].site, D) === null && V.opened(me, 'heart', s3[0].id, D) === null && me.story.b == 0);
	const o1 = V.opened(me, v[0].star, s3[0].id, D);
	ok('10. the first vault opened: the first bearing, no rival, "Patrons" begins', !o1.come && me.story.b == 1 && me.story.m.patrons == 1 && o1.events.some(x => x.id == 'patrons') && sound(me), o1);
	{ const here = pl.anchorages[0].map(id => T.portFor(X.starById(id), D)), mk = E.market(X.starById(pl.anchorages[0][0]), D, {port: T.portsAt(X.starById(pl.anchorages[0][0]), D)[0], P: me});
		ok('11. the anchorages by it have woken, and no others: Precursor docks nobody holds, with fuel and a market in standard units', here.every(p => p && p.anchorage && !p.maw && p.owner === null && p.world) && pl.anchorages[1].concat(pl.anchorages[2]).every(id => !T.portFor(X.starById(id), D)) && mk.currency == 'SU' && Object.values(mk.prices).some(q => !q.none), [here, mk.prices.Fuel]);
		ok('12. the Steward is there', A.steward(me, here[0]).state == 'known' && Sy.target(me).star == V.dock(me).star && pl.anchorages[0].includes(V.dock(me).star) && whole(Sy.journal(me))) }
	T.wakened(pl.anchorages.flat());
	ok('13. awake, a lone outpost on the ground there stays as it was; asleep again, everything is as before', stars.every((s, i) => { const now = T.portsAt(s, D); return now[0].woken && JSON.stringify(now.slice(1).map(q => [q.id, q.lat, q.lone])) == JSON.stringify(JSON.parse(before[i]).map(q => [q.id, q.lat, q.lone])) }) && (T.wakened([]), stars.every((s, i) => JSON.stringify(T.portsAt(s, D)) == before[i])));
	/* ---- the patrons ---- */
	const op = V.options(me, D), ids = op.map(o => o.id);
	ok('14. whom to tell: the pilot\'s own power and its friends, the Marshals, a free port, a syndicate (a grey pilot), nobody; each with what it brings', ids[0] == 'power:major9' && ids.includes('marshals') && ids.includes('freeport') && ids.includes('syndicate') && ids[ids.length - 1] == 'nobody' && ids.filter(i => /^power/.test(i)).every(i => me.rep[i.slice(6)] >= 100) && op.every(o => o.name && o.text.length > 30 && whole(o)), op);
	{ const w = second(); w.bounties[F.byId('major9').currency.code] = 1e7; w.lawful = 60; const l = V.options(w, D).map(o => o.id);
		ok('15. not the Marshals for the wanted, nor a syndicate for the lawful; what is not offered can\'t be chosen', !l.includes('marshals') && !l.includes('syndicate') && !V.choose(w, 'marshals', D).events.length && !V.choose(w, 'x', D).events.length && w.story.p === null && w.story.m.patrons == 1) }
	{ const p = told('power:major9'), b = second(), foe = F.majors().find(m => F.relation('major9', m.id) < 0);
		ok('16. a power told: its standing up, its enemies\' down, nothing paid; the other two sites are marked', p.story.p == 'power:major9' && p.rep.major9 - b.rep.major9 == 120 && p.rep[foe.id] < b.rep[foe.id] && JSON.stringify(p.wallet) == JSON.stringify(b.wallet) && [1, 2].every(k => X.found(p, v[k].star, s3[k].id) && V.sites(p, v[k].star).length == 1) && p.story.m.vaults == 1 && sound(p) && !V.choose(p, 'nobody', D).events.length, p.r) }
	{ const p = told('marshals'), b = second(); ok('17. the Marshals told: the law thinks better of the pilot, the gangs worse', p.lawful > b.lawful && F.minors().filter(m => m.type == 'criminal').every(m => p.rep[m.id] == b.rep[m.id] - 60)) }
	{ const p = told('freeport'), b = second(), c = F.byId('major9').currency.code; ok('18. a free port told: it is one of them by name, and pays for the first bearing\'s records', /^freeport:freeport\d$/.test(p.story.p) && Math.abs(p.wallet[c] - b.wallet[c] - V.ACT.records * E.rate(c, D)) < 2 && p.r.lines.length == 1 && whole(p.r.lines) && sound(p), [p.story.p, p.r.lines]) }
	{ const p = told('syndicate'), b = second(); ok('19. a syndicate told: it pays, and every great power cools', /^syndicate:criminal\d$/.test(p.story.p) && F.majors().every(m => p.rep[m.id] == b.rep[m.id] - 40) && p.r.lines.length == 1 && sound(p), p.r) }
	{ const p = told('nobody'), b = second(); ok('20. nobody told: nothing moves, and the story goes on', p.story.p == 'nobody' && JSON.stringify(p.rep) == JSON.stringify(b.rep) && p.lawful == b.lawful && p.story.m.vaults == 1) }
	/* ---- the rival ---- */
	{ const r = w => V.rival(told(w)), pw = r('power:major9');
		ok('21. the rival by the patron: a power\'s enemy\'s navy; a gang against the Marshals, a free port or nobody; the Marshals against a syndicate', pw.kind == 'navy' && F.relation('major9', pw.id) < 0 && ['marshals', 'freeport', 'nobody'].every(w => r(w).kind == 'gang' && F.byId(r(w).id).type == 'criminal') && r('syndicate').kind == 'marshals' && V.rival(me) === null, pw);
		const b9 = F.majors().map(m => ({id: m.id, r: V.rival({origin: m.id, story: {p: 'power:' + m.id}})})), ally = F.majors().filter(m => F.relation('major9', m.id) < 0).map(m => V.rival({origin: 'major9', story: {p: 'power:' + m.id}}).id);
		ok('22. every power has one; a pilot who tells an enemy of its own people is not set against its own navy', b9.every(x => x.r.kind == 'navy' && F.relation(x.id, x.r.id) < 0) && !ally.includes('major9'), ally) }
	{ const all = ['marshals'].concat(F.majors().map(m => m.id), F.minors().filter(m => m.type == 'criminal').map(m => m.id)), who = ['power', 'marshals', 'freeport', 'syndicate', 'nobody'].map(w => V.base(told(w == 'power' ? 'power:major9' : w))), st = who.map(b => X.starById(b.star));
		ok('23. its command ship lies in the Glow, at a star with worlds, unclaimed and with no port, the same every time', all.length == 17 && st.every(s => s && G.regionAt(s.x, s.y, s.z).name == 'Glow' && G.system(s).planets.length && !T.portsAt(s, D).length) && JSON.stringify(V.base(told('nobody'))) == JSON.stringify(who[4]), who) }
	const q = told('nobody');
	ok('24. it waits over the second and third vaults, and nowhere else', V.waits(q, v[1].star).k == 1 && V.waits(q, v[2].star).k == 2 && !V.waits(q, v[0].star) && !V.waits(q, V.base(q).star) && !V.waits(me, v[1].star) && whole(V.card(q, v[1].star, '14 km')) && whole(V.seen(q, v[1].star)));
	for (const w of ['power:major9', 'nobody', 'syndicate']) { const p = told(w), c1 = V.crew(p, v[1].star, () => 0.4); p.story.f.v1 = 3; const c2 = V.crew(p, v[2].star, () => 0.4); p.story.f.v1 = 4; const c3 = V.crew(p, V.base(p).star, () => 0.4);
		ok('25. its ships (' + V.rival(p).kind + '): two or three, armed, hostile whatever the pilot\'s standing; more at the second meeting, a command ship at its base', [c1, c2, c3].every(c => c.length >= 2 && c.length <= 3 && c.every(n => n.ship && n.ship.hard.some(Boolean) && En.hostile(p, n))) && c2[0].ship.size == 'L' && c3[0].command && !c1.some(n => n.command) && c1.every(n => n.ship.size != 'L'), [c1, c2, c3].map(c => c.map(n => n.role + ' ' + n.ship.size))) }
	{ const s = X.starById(v[1].star), sc = Sc.build(s, {day: D}), bs = sc.bodies.filter(b => b.kind == 'planet').map(b => ({pos: b.pos, hold: b.radius + Sc.lockAlt(b), n: b.name})), b = bs.find(x => x.n == s3[1].world), p = b && A.spot(Sc.v.add(b.pos, [0, 0, b.hold]), bs, s.id);
		ok('26. they wait clear of every world\'s hold; cruise drops out by them; they have a sign of their own', b && bs.every(o => Sc.v.len(Sc.v.sub(o.pos, p)) > o.hold) && Sc.dropRange({kind: 'rivalwing'}) < A.ACT.spring && Nv.about({kind: 'rivalwing'}).words.join() == 'Rival ships') }
	/* every way a bearing can go */
	const id = k => s3[k].id, kept = (p, k) => V.stateOf(p, k) == 3;
	{ const p = copy(q), a = V.beaten(p, v[1].star, D), s1 = V.stateOf(p, 1), none = V.waits(p, v[1].star), b = V.opened(p, v[1].star, id(1), D);
		ok('27. the rival beaten first, then the vault opened: the bearing is the pilot\'s, and nobody comes', s1 == 1 && !none && a.lines.length == 1 && !a.events.length && !b.come && kept(p, 1) && p.story.b == 2 && b.events.some(x => x.id == 'vaults' && x.n == 1) && sound(p), [a, b]) }
	{ const p = copy(q), b = V.opened(p, v[2].star, id(2), D), n0 = p.story.b, j = Sy.journal(p).current.find(c => c.id == 'vaults').text, a = V.beaten(p, v[2].star, D);
		ok('28. opened with the rival there: they come down for it; beaten, it is the pilot\'s (the third vault first, too)', b.come && n0 == 1 && /with .+ after it/.test(j) && whole(j) && kept(p, 2) && p.story.b == 2 && a.lines.length == 1 && Sy.target(p).star == v[1].star && pl.anchorages[2].every(x => p.story.w.includes(x)) && sound(p), [b, j, a]) }
	{ const p = copy(q); V.opened(p, v[1].star, id(1), D); const same = V.away(p, v[1].star, D), off = V.away(p, 'heart', D);
		ok('29. or got away with, to another system', !same.events.length && off.events.length == 1 && kept(p, 1) && p.story.b == 2 && !V.away(p, 'heart', D).events.length) }
	const back = (p, say) => { const b = V.base(p), j = Sy.journal(p), w = V.waits(p, b.star), r = V.beaten(p, b.star, D); ok(say, w && w.base && j.current.some(c => c.id == 'vaults' && c.place.star == b.star && c.text.includes(b.name)) && whole(j) && r.events.length && !V.waits(p, b.star) && !p.story.f.lost && sound(p), [w, j, r]) };
	{ const p = copy(q); V.opened(p, v[1].star, id(1), D); const l = V.lost(p, v[1].star, D);
		ok('30. the ship lost to them with it aboard: they have it, the Steward says where, nothing else is lost', V.stateOf(p, 1) == 4 && p.story.b == 1 && p.story.f.lost == 1 && l.lines[0].includes(V.base(p).name) && whole(l.lines) && !V.lost(p, v[1].star, D).lines.length && sound(p) && /can hear where from here/.test(V.said(p).now.join()) && whole(V.said(p)), [l, V.said(p).now]);
		back(p, '31. it waits on their command ship, and is taken back there'); ok('32. and counts then', kept(p, 1) && p.story.b == 2) }
	{ const p = copy(q); V.lost(p, v[1].star, D); V.lost(p, v[2].star, D); const w = p.story.w.length, had = V.opened(p, v[1].star, id(1), D);
		ok('33. lost before the vault was opened: they have opened it, the anchorages wake all the same, and it holds no bearing any more', p.story.f.lost == 2 && w == pl.anchorages.flat().length && !had.come && !had.events.length && p.story.b == 1 && /two bearings/.test(V.card(p, V.base(p).star, 'x').line2), had);
		const l = V.lost(p, V.base(p).star, D); ok('34. beaten at the command ship, nothing more is lost', !l.lines.length && V.waits(p, V.base(p).star).base);
		back(p, '35. both taken back at once'); ok('36. which ends the act', p.story.b == 3 && p.story.m.vaults == 2 && Sy.waiting(p)) }
	/* ---- the act's end, for every power's pilots and every patron ---- */
	{ const bad = []; let n = 0; for (const m of F.majors()) for (const w of ['power:' + m.id, 'marshals', 'freeport', 'syndicate', 'nobody']) {
		const p = told(w, m.id), out = [p.r.lines, V.said(p), Sy.journal(p)]; for (const k of [1, 2]) { out.push(V.seen(p, v[k].star), V.card(p, v[k].star, '1 km'), V.opened(p, v[k].star, id(k), D), V.said(p), Sy.journal(p), V.beaten(p, v[k].star, D), sound(p)) } out.push(V.said(p), Sy.journal(p), ...['crowd.began', 'vault1.began', 'vault1.done', 'vaults.done'].map(c => V.call(p, ...c.split('.')))); n++;
		if (!whole(out) || out.includes(false) || !Sy.waiting(p) || p.story.b != 3 || p.story.a != 2 || p.story.m.tide) bad.push([m.id, w, JSON.stringify(out).match(/.{60}(…|undefined|null|NaN|[Tt]he [Tt]he |\{\w+\}).{30}/)]) }
		ok('37. played through by a pilot of each of the twelve powers with each kind of patron: every line whole, three bearings, the act over and Act III not begun', n == 60 && !bad.length, bad) }
	{ const p = told('nobody'); for (const k of [1, 2]) { V.beaten(p, v[k].star, D); V.opened(p, v[k].star, id(k), D) } const j = Sy.journal(p), sz = JSON.stringify(Sy.pack(p.story)).length - JSON.stringify(p.story.w).length;
		ok('38. then the Steward listens, the journal says why, and the save is still small', /still being made/.test(j.wait) && !j.current.length && A.steward(p, anch).busy && /Three bearings/.test(V.said(p).now.join()) && sz < 200, [j, sz]);
		Sy.STORY.built = 3; const r = Sy.docked(p, anch, 400); Sy.STORY.built = 2; ok('39. once Act III is built, such a pilot goes straight on', r.some(x => x.id == 'tide' && x.what == 'began') && r.some(x => x.id == 'lock'), r) }
	{ Sy.STORY.built = 1; const old = pilot(), w = Sy.waiting(old); Sy.STORY.built = 2; const r = Sy.docked(old, {cls: 'halo'}, 300); ok('40. a pilot who finished Act I before this was made goes on at the next dock, and the Steward calls', w && r.some(x => x.id == 'crowd' && x.what == 'began') && /into your ship/.test(V.call(old, 'crowd', 'began'))) }
	{ req('tide.js'); req('ending.js'); const src = ['vaults.js', 'echoes.js', 'port.js', 'play.js'].map(f => require('fs').readFileSync(path.join(DIR, f), 'utf8')).join(''), keys = [...new Set([...src.matchAll(/'(story\.[a-z0-9.]*[a-z0-9])'/gi)].map(m => m[1]))].filter(k => !/\.js$/.test(k)), miss = keys.filter(k => Sy.TEXT[k] == null && !Object.keys(Sy.TEXT).some(x => x.startsWith(k)));
		ok('41. every key the act uses has its words', keys.length > 50 && !miss.length, miss) }
} catch (e) { N++; console.log('FAIL (threw) ' + (e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
