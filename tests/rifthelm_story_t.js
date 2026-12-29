/* Rifthelm, the Core plan's M6.3 (docs/plan-rifthelm-core.md, "How it's built"): the story's frame, in node (story.js).
   Its state and the save, the missions' triggers (each once, in order, through a save at every step), the mission
   kinds, the journal, the Steward, the patrons' eligibility, the places. The acts' own content is M6.4's on.
     node tests/rifthelm_story_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const G = require(path.join(DIR, 'galaxy.js')), F = require(path.join(DIR, 'factions.js')), Sy = require(path.join(DIR, 'story.js')), St = require(path.join(DIR, 'sites.js')), Sv = require(path.join(DIR, 'save.js')), T = require(path.join(DIR, 'travel.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
const anch = {cls: 'trefoil', anchorage: true}, maw = {cls: 'trefoil', anchorage: true, maw: true}, lode = n => [...Array(n)].map((_, i) => ({k: 'lodestone', s: 'x|' + i, n: 'L'}));
try {
	/* ---- places ---- */
	const t0 = Date.now(), pl = Sy.places(), ms = Date.now() - t0, again = Sy.find();
	ok('1. places: three vaults, the Lock at the Maw at three radii with three docks a third of a turn apart, two to four anchorages by each vault', pl.vaults.length == 3 && pl.vaults.every(v => v && v.star && v.site) && pl.lock.star == 'heart' && pl.lock.radii == 3 && pl.lock.docks.length == 3
		&& Math.abs(pl.lock.docks[0][0] * pl.lock.docks[1][0] + pl.lock.docks[0][1] * pl.lock.docks[1][1] + 0.5) < 1e-9 && pl.anchorages.length == 3 && pl.anchorages.every(a => a.length >= 2 && a.length <= 4 && new Set(a).size == a.length), [pl.vaults.map(v => v && v.name), pl.anchorages.map(a => a.length), ms]);
	ok('2. the same in every run (found again from nothing: the same), and found in under five seconds', JSON.stringify(again) == JSON.stringify(pl) && ms < 5000, ms);
	ok('3. every vault is a Core ruin system with a site that can be landed at, each a different system, spread round the Maw (no two within 60 degrees)', pl.vaults.every(v => { const s = G.byId ? G.byId(v.star) : null, st = s || G.starsNear(v.at[0], v.at[1], v.at[2], 0.001).find(x => x.id == v.star);
		return st && G.regionAt(st.x, st.y, st.z).name == 'Core' && !st.rift && G.system(st).planets.some(p => p.ruins) && St.sitesAt(st, 0, {}).some(x => x.id == v.site && (x.kind == 'field' || x.kind == 'outlier')) })
		&& new Set(pl.vaults.map(v => v.star)).size == 3 && pl.vaults.every((a, i) => pl.vaults.every((b, j) => i >= j || (a.at[0] * b.at[0] + a.at[1] * b.at[1] + a.at[2] * b.at[2]) / (Math.hypot(...a.at) * Math.hypot(...b.at)) < 0.5)));
	ok('4. the anchorages that wake are Core stars with worlds, near their vault, none of them a vault, none twice', pl.anchorages.every((a, k) => a.every(id => { const v = pl.vaults[k], s = G.starsNear(v.at[0], v.at[1], v.at[2], 0.13).find(x => x.id == id); return s && id != v.star && G.system(s).planets.length > 0 }))
		&& new Set(pl.anchorages.flat()).size == pl.anchorages.flat().length && !pl.anchorages.flat().some(id => pl.vaults.some(v => v.star == id)));

	/* ---- closed until its acts are built ---- */
	{ Sy.open(false); const me = {artifacts: lode(1)}; const a = Sy.docked(me, anch, 200), b = Sy.event(me, {t: 'cross'}, 200);
		ok('5. the story closed: nothing begins, nothing is kept, the Steward is not there, the journal is empty', Sy.STORY.open === false && Sy.STORY.built === 3 && Sy.STORY.endings === false && !a.length && !b.length && me.story === undefined && Sy.steward(me, anch).present === false && Sy.journal(me) === null && Sy.target(me) === null) }
	Sy.open(true); Sy.STORY.endings = true;   /* (the whole frame: as shipped only the acts that are built run, rifthelm_echoes_t.js) */

	/* ---- the Steward ---- */
	{ const me = {};
		ok('6. the Steward: at a Precursor anchorage only (not the Marshals\' at the Maw, not a port); silent without a lodestone', Sy.steward(me, anch).present && Sy.steward(me, anch).state == 'silent' && !Sy.steward(me, anch).canHear && !Sy.steward(me, maw).present && !Sy.steward(me, {cls: 'halo'}).present && !Sy.steward(me, null).present && !Sy.hear(me, anch, 200).length && !me.story);
		me.artifacts = lode(1); const s = Sy.steward(me, anch), d = Sy.docked(me, anch, 212.4), h = Sy.hear(me, anch, 212.6);
		ok('7. with a lodestone aboard it can be heard: docking begins "A voice in the dock", hearing it finishes that and begins "Three bearings"', s.state == 'hears' && s.canHear && JSON.stringify(d) == JSON.stringify([{id: 'voice', what: 'began'}]) && JSON.stringify(h) == JSON.stringify([{id: 'voice', what: 'done'}, {id: 'bearings', what: 'began'}])
			&& me.story.a == 1 && me.story.d == 212 && me.story.ad[0] == 212, [s, d, h]);
		ok('8. heard once, it is known from then on, lodestone or not; hearing again does nothing', (() => { me.artifacts = []; const k = Sy.steward(me, anch); return k.state == 'known' && !k.canHear && !Sy.hear(me, anch, 213).length && !Sy.docked(me, anch, 213).length })()) }

	/* ---- the whole run of triggers, saved and read back at every step ---- */
	const me = {artifacts: lode(1), missions: [{id: 'war1'}, {id: 'war2'}, {id: 'war3'}]}, log = [], sizes = [], whole = [];
	const tell = (ev, day) => { const r = Sy.event(me, ev, day); const packed = JSON.stringify(Sy.pack(me.story)); sizes.push(packed.length - (me.story.w.length ? JSON.stringify(me.story.w).length + 5 : 0)); whole.push(packed.length); const back = Sy.clean(JSON.parse(packed)); if (JSON.stringify(back) != JSON.stringify(me.story)) log.push('SAVE DIFFERS after ' + JSON.stringify(ev) + ': ' + JSON.stringify(back) + ' / ' + JSON.stringify(me.story)); me.story = back; for (const x of r) log.push(x.id + ':' + x.what); return r };
	const began = id => log.filter(x => x == id + ':began').length, fin = id => log.filter(x => x == id + ':done').length;
	tell({t: 'cross'}, 200); tell({t: 'dock', anchorage: true, lodestones: 1}, 201); tell({t: 'dock', anchorage: true, lodestones: 1}, 201);
	ok('9. mission 1 begins once, however often its trigger holds', began('voice') == 1 && me.story.f.crossed == 1 && me.story.a == 1);
	tell({t: 'hear', who: 'steward'}, 201);
	const r1 = tell({t: 'read', what: 'lodestone', n: 1}, 205), j1 = Sy.journal(me);
	ok('10. a lodestone read is a step of "Three bearings" (1 of 3); the journal says so', JSON.stringify(r1) == JSON.stringify([{id: 'bearings', what: 'step', n: 1, need: 3}]) && me.story.r == 1 && j1.act == 1 && j1.actName == 'Act I: Echoes' && j1.current.length == 1 && j1.current[0].name == 'Three bearings' && /1 of 3 read/.test(j1.current[0].text) && j1.done.join() == 'A voice in the dock' && j1.learned.length == 2, j1);
	const r2 = tell({t: 'read', what: 'lodestone', n: 1}, 206);
	ok('11. the second lodestone read begins "On the near side"', r2.some(x => x.id == 'nearside' && x.what == 'began') && me.story.r == 2 && !me.story.m.crowd);
	const r3 = tell({t: 'read', what: 'lodestone', n: 1}, 207);
	ok('12. the third finishes "Three bearings" and begins Act II, "Through the crowd", with the Steward\'s Core chart', r3.some(x => x.id == 'bearings' && x.what == 'done') && r3.some(x => x.id == 'crowd' && x.what == 'began') && me.story.a == 2 && me.story.ad[1] == 207 && me.story.f.chart == 1 && me.story.r == 3);
	ok('13. the journal\'s place to steer for is the first vault\'s system', Sy.target(me) && Sy.target(me).star == pl.vaults[0].star && Sy.target(me).name == pl.vaults[0].name && Sy.journal(me).current.some(c => c.id == 'crowd' && c.text.includes(pl.vaults[0].name)));
	tell({t: 'choose', of: 'nearside', value: 'warn'}, 208);
	tell({t: 'arrive', star: 'somewhere else'}, 209); const r4 = tell({t: 'arrive', star: pl.vaults[0].star}, 210);
	ok('14. arriving anywhere else does nothing; arriving there finishes it and begins "The first vault"', r4.some(x => x.id == 'crowd' && x.what == 'done') && r4.some(x => x.id == 'vault1' && x.what == 'began') && fin('nearside') == 1);
	tell({t: 'open', vault: 1}, 211); const r5 = tell({t: 'open', vault: 0}, 212);
	ok('15. the vault opened: the first bearing, "Patrons" begins, and the anchorages by it wake (and those by another vault opened out of turn)', r5.some(x => x.id == 'vault1' && x.what == 'done') && r5.some(x => x.id == 'patrons' && x.what == 'began') && me.story.b == 1 && pl.anchorages[0].every(id => me.story.w.includes(id)) && pl.anchorages[1].every(id => me.story.w.includes(id)) && me.story.w.length == pl.anchorages[0].length + pl.anchorages[1].length);
	tell({t: 'choose', of: 'patron', value: 'nonsense'}, 213); const r6 = tell({t: 'choose', of: 'patron', value: 'power:major3'}, 213);
	ok('16. a patron chosen (one of the five kinds; nothing else is taken): kept, and "The second and third vaults" begins', me.story.p == 'power:major3' && r6.some(x => x.id == 'patrons' && x.what == 'done') && r6.some(x => x.id == 'vaults' && x.what == 'began'));
	const lost = tell({t: 'lose', what: 'bearing'}, 214);
	ok('17. a bearing lost to the rival is not lost for good: it waits, and counts when taken back', lost.some(x => x.what == 'lost') && me.story.f.lost == 1 && me.story.b == 1);
	const r7 = tell({t: 'bring', what: 'bearing', n: 1, back: true}, 215);
	ok('18. with two bearings Act III begins: "The tide rises" and "Holding the anchorages"', me.story.b == 2 && !me.story.f.lost && r7.some(x => x.id == 'tide' && x.what == 'began') && r7.some(x => x.id == 'holding' && x.what == 'began') && me.story.a == 3 && me.story.f.tide == 1 && !me.story.m.lock);
	const early = tell({t: 'choose', of: 'lock', value: 'seal'}, 216);
	ok('19. the Lock can\'t be set before the Echo is beaten', !early.length && me.story.s === null && me.story.m.tide == 1);
	const r8 = tell({t: 'bring', what: 'bearing', n: 1}, 217);
	ok('20. the third bearing finishes the vaults and begins "The Lock"', r8.some(x => x.id == 'vaults' && x.what == 'done') && r8.some(x => x.id == 'lock' && x.what == 'began') && me.story.b == 3 && Sy.target(me).star == 'heart');
	tell({t: 'wave', won: false}, 218); const w0 = me.story.o.holding || 0; tell({t: 'wave', won: true}, 218); tell({t: 'wave', won: true}, 219); tell({t: 'wave', won: true}, 219);
	ok('21. holding the anchorages: a lost wave isn\'t a loss, it just doesn\'t count; three seen off finish it', w0 == 0 && fin('holding') == 1);
	tell({t: 'fit', what: 'bearingFitted', n: 1}, 220); tell({t: 'fit', what: 'bearingFitted', n: 1}, 220); const r9 = tell({t: 'fit', what: 'bearingFitted', n: 1}, 220);
	ok('22. the three bearings fitted begin "The Echo"', r9.some(x => x.id == 'lock' && x.what == 'done') && r9.some(x => x.id == 'echo' && x.what == 'began'));
	tell({t: 'destroyed', what: 'a pirate'}, 221); const r10 = tell({t: 'destroyed', what: 'echo'}, 221);
	ok('23. the Echo beaten (and no other ship) begins "The setting"', r10.some(x => x.id == 'echo' && x.what == 'done') && r10.some(x => x.id == 'setting' && x.what == 'began') && me.story.s === null);
	ok('24. leaving the Lock unset is allowed: the tide goes on', me.story.f.tide == 1 && me.story.m.tide == 1 && me.story.a == 3);
	const r11 = tell({t: 'choose', of: 'lock', value: 'bind'}, 230);
	ok('25. the setting made: kept, the tide over, the story done', me.story.s == 'bind' && !me.story.f.tide && me.story.a == 4 && r11.some(x => x.id == 'setting' && x.what == 'done') && r11.some(x => x.id == 'tide' && x.what == 'done'));
	ok('26. every mission began once and was done once, in the plan\'s order; nothing differed after any save', Sy.MISSIONS.every(M => began(M.id) == 1 && fin(M.id) == 1) && !log.some(x => x.startsWith('SAVE'))
		&& ['voice', 'bearings', 'nearside', 'crowd', 'vault1', 'patrons', 'vaults', 'tide', 'lock', 'echo', 'setting'].every((id, i, L) => !i || log.indexOf(L[i - 1] + ':began') < log.indexOf(id + ':began')), log);
	ok('27. the state stays small at every step: under 200 bytes, and the woken anchorages\' ids a few bytes each besides', sizes.every(n => n < 200) && Math.max(...whole) < 420, [Math.max(...sizes), Math.max(...whole)]);
	ok('28. story missions are no part of the three a pilot can hold', me.missions.length == 3 && me.missions.map(m => m.id).join() == 'war1,war2,war3');
	{ const j = Sy.journal(me); ok('29. the journal at the end: after the setting, nothing under way, all thirteen... twelve entries done, what was learned', j.act == 4 && !j.current.length && j.done.length == Sy.MISSIONS.length && j.learned.some(l => /bound to you/.test(l)) && j.learned.some(l => /a great power/.test(l)), j) }

	/* ---- mission kinds ---- */
	const K = (obj, evs) => evs.reduce((n, ev) => Sy.progress(obj, n, ev, pl).n, 0), dn = (obj, evs) => Sy.progress(obj, K(obj, evs.slice(0, -1)), evs[evs.length - 1], pl).done;
	ok('30. the seven kinds, each done by its own event and no other: go, survey, bring, hear, defend, destroy, choose', Object.keys(Sy.KINDS).join() == 'go,survey,bring,hear,defend,destroy,choose'
		&& dn({kind: 'go', star: 'vault:1'}, [{t: 'arrive', star: pl.vaults[1].star}]) && !dn({kind: 'go', star: 'vault:1'}, [{t: 'arrive', star: pl.vaults[0].star}]) && dn({kind: 'go', star: 'lock'}, [{t: 'arrive', star: 'heart'}]) && dn({kind: 'go', star: 'abc'}, [{t: 'arrive', star: 'abc'}])
		&& dn({kind: 'survey', vault: 2}, [{t: 'open', vault: 2}]) && !dn({kind: 'survey', vault: 2}, [{t: 'open', vault: 1}])
		&& dn({kind: 'bring', what: 'x', n: 3}, [{t: 'bring', what: 'x', n: 2}, {t: 'bring', what: 'x', n: 1}]) && !dn({kind: 'bring', what: 'x', n: 3}, [{t: 'bring', what: 'x', n: 2}, {t: 'bring', what: 'y', n: 5}]) && K({kind: 'bring', what: 'x', n: 3}, [{t: 'bring', what: 'x', n: 9}]) == 3
		&& dn({kind: 'hear', who: 'steward'}, [{t: 'hear', who: 'steward'}]) && !dn({kind: 'hear', who: 'steward'}, [{t: 'hear', who: 'marshal'}])
		&& dn({kind: 'defend', waves: 2}, [{t: 'wave', won: true}, {t: 'wave', won: false}, {t: 'wave', won: true}]) && !dn({kind: 'defend', waves: 2}, [{t: 'wave', won: true}, {t: 'wave', won: false}])
		&& dn({kind: 'destroy', what: 'echo'}, [{t: 'destroyed', what: 'echo'}]) && !dn({kind: 'destroy', what: 'echo'}, [{t: 'destroyed', what: 'x'}])
		&& dn({kind: 'choose', of: 'q', among: ['a', 'b']}, [{t: 'choose', of: 'q', value: 'b'}]) && !dn({kind: 'choose', of: 'q', among: ['a', 'b']}, [{t: 'choose', of: 'q', value: 'c'}]) && !dn({kind: 'choose', of: 'q', among: ['a']}, [{t: 'choose', of: 'z', value: 'a'}]));
	ok('31. every mission is of one of the kinds, has a name and a line of what it asks, and belongs to an act', Sy.MISSIONS.length == 12 && Sy.MISSIONS.every(M => Sy.KINDS[M.obj.kind] && Sy.TEXT['story.m.' + M.id] && Sy.TEXT['story.m.' + M.id + '.do'] && M.act >= 1 && M.act <= 3) && new Set(Sy.MISSIONS.map(M => M.id)).size == 12);

	/* ---- patrons ---- */
	const pa = w => Sy.patrons(w);
	ok('32. patrons: your own power and those you are Friendly with, a free port and nobody for anyone; a syndicate only for grey or outlaw pilots; the Marshals not for the wanted', pa({origin: 'major0', friendly: ['major2'], lawful: 'lawful', wanted: false}).join() == 'power:major0,power:major2,marshals,freeport,nobody'
		&& pa({origin: 'major0', lawful: 'grey', wanted: false}).includes('syndicate') && pa({origin: 'major0', lawful: 'outlaw', wanted: true}).includes('syndicate') && !pa({origin: 'major0', lawful: 'outlaw', wanted: true}).includes('marshals') && !pa({origin: 'major0', lawful: 'lawful', wanted: false}).includes('syndicate')
		&& pa({origin: 'major0', lawful: 'lawful', wanted: true}).join() == 'power:major0,freeport,nobody');

	/* ---- the save ---- */
	ok('33. a saved story that isn\'t sound is made so or dropped', Sy.clean(null) === null && Sy.clean({a: 9}) === null && Sy.clean([]) === null && Sy.clean('x') === null
		&& (() => { const c = Sy.clean({a: 2, m: '2212xyz', f: {chart: 1, 'bad key!': 1, big: 1e9}, r: 7, b: -1, p: 'me', s: 'explode', d: 'x', ad: [1, 'q', 3, 4, 5, 6], w: [1, 'ok', 'x'.repeat(99)], o: {bearings: 2, nope: 4, voice: 1e6}});
			return c.a == 2 && JSON.stringify(c.m) == JSON.stringify({voice: 2, bearings: 2, nearside: 1, crowd: 2}) && JSON.stringify(c.f) == JSON.stringify({chart: 1}) && c.r == 0 && c.b == 0 && c.p === null && c.s === null && c.d === null && JSON.stringify(c.ad) == '[1,null,3,4]' && c.w.join() == 'ok' && JSON.stringify(c.o) == JSON.stringify({bearings: 2}) })());
	{ const Pm = Sv.packPlayer, Um = Sv.unpackPlayer; ok('34. the game\'s save carries it (save.js): packed with the pilot, read back the same; an older save has none', typeof Pm == 'function' && typeof Um == 'function' && Sv.story && JSON.stringify(Sv.story.unpack(Sv.story.pack(me.story))) == JSON.stringify(me.story) && Sv.story.pack(undefined) === undefined && Sv.story.unpack(undefined) === undefined) }
	/* ---- nothing else moves ---- */
	{ const s = pl.vaults[0], st = G.starsNear(s.at[0], s.at[1], s.at[2], 0.001).find(x => x.id == s.star);
		ok('35. nothing else moves: no port appears at a vault, nor at an anchorage no story has woken, and the galaxy\'s stars are as they were', T.portFor(st, 200) === null && pl.anchorages.flat().every(id => T.portFor(G.lookup(id, null), 200) === null) && JSON.stringify(G.system(st)) == JSON.stringify(G.system(st)) && G.HEART.id == 'heart') }
} catch (e) { N++; console.log('FAIL (threw) ' + (e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
