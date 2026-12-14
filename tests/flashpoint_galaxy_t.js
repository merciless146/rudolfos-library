/* Rifthelm: Flashpoint, Part 0 (docs/plan-flashpoint.md; Stage A, item 1): the galaxy record both games share, the
   mercenaries' six slots, the revision and the merge of two games open at once (save.js, galstore.js), the
   mercenary (flashpoint/merc.js) and the choice of games by address (chooser.js).
     node tests/flashpoint_galaxy_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const Sv = require(W + '/save.js'), GS = require(W + '/galstore.js'), M = require(W + '/flashpoint/merc.js'), Ch = require(W + '/chooser.js'), F = require(W + '/factions.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const clone = x => JSON.parse(JSON.stringify(x));
const home = F.majors()[0], other = F.majors()[3];

/* the record */
const g0 = Sv.newGalaxy(200);
ok('1. a new galaxy has six empty mercenary slots beside the six pilots, no assaults, revision 0', g0.mercs.length == 6 && g0.mercs.every(x => x === null) && g0.slots.length == 6 && g0.mseq == 0 && g0.mcur == null && g0.rev == 0 && Array.isArray(g0.world.assaults));
const old = clone(g0); delete old.mercs; delete old.mseq; delete old.mcur; delete old.rev; delete old.world.assaults;
const u0 = Sv.unpackGalaxy(old);
ok('2. a galaxy saved before them (0.9.14) loads, with six empty mercenary slots and revision 0', u0 && u0.mercs.length == 6 && u0.mercs.every(x => x === null) && u0.rev == 0 && u0.mseq == 0 && u0.world.assaults.length == 0, u0);
const m1 = M.make('m1', home.id, {name: 'Vale Orsk', diff: 'admiral'}, 200);
const g1 = clone(g0); g1.mercs[2] = M.summary(m1); g1.mcur = 2; g1.mseq = 1; g1.rev = 7; g1.world.assaults = [{id: 'a1', war: 'x'}];
const u1 = Sv.unpackGalaxy(clone(g1));
ok('3. the mercenaries\' slots, the one played last, their count, the revision and assaults are kept', u1.mercs[2] && u1.mercs[2].id == 'm1' && u1.mcur == 2 && u1.mseq == 1 && u1.rev == 7 && u1.world.assaults[0].id == 'a1', u1);
const bad = clone(g1); bad.mercs[0] = {id: 'p3', origin: home.id}; bad.mercs[1] = {id: 'm2'}; bad.mcur = 0;
const ub = Sv.unpackGalaxy(bad);
ok('4. a slot that isn\'t a mercenary\'s (a pilot\'s id, no origin) is read as empty, and mcur pointing at it as none', ub.mercs[0] === null && ub.mercs[1] === null && ub.mcur == null, ub.mercs);
const pk = Sv.packGalaxy(u1, null, null, 210);
ok('5. packed (as both games save it): mercenaries, revision and assaults go with it; the day moves on', pk.mercs[2].id == 'm1' && pk.mcur == 2 && pk.mseq == 1 && pk.rev == 7 && pk.world.assaults.length == 1 && pk.day == 210);
const sp = Sv.split(pk), back = Sv.unpackGalaxy(Sv.merge(clone(sp.head), clone(sp.parts)));
ok('6. over its ten records and back (0.5.8\'s split): the mercenaries and assaults are in the head, and come back', 'mercs' in sp.head && sp.head.world.assaults.length == 1 && back.mercs[2].id == 'm1' && back.world.assaults[0].id == 'a1');
/* a pilot's own save leaves the mercenaries alone */
const Pl = {markets: {}, mined: {}, warEvents: [], colonies: [], others: []};
ok('7. a pilot\'s save (packGalaxy with the pilot) keeps the mercenaries\' slots as they were', Sv.packGalaxy(u1, Pl, 'p1', 200).mercs[2].id == 'm1');

/* the merge: two games open at once */
const base = Sv.newGalaxy(200); base.slots[0] = {id: 'p1', origin: home.id, name: 'Ash'}; base.seq = 1; base.cur = 0;
base.world.warEvents = [{war: 'w1', system: 's1', side: home.id, effort: 3, day: 201}];
base.world.colonies = [{id: 'c1', owner: 'p1', star: {id: 'c1'}, stage: 'done', pop: 5}, {id: 'c2', owner: 'p2', star: {id: 'c2'}, stage: 'done', pop: 1}];
base.world.markets = {'x|halo': {day: 201, n: 1}};
/* Rifthelm (pilot p1) goes on: two more kills, its colony grows, a market traded */
const rift = clone(base); rift.world.warEvents.push({war: 'w1', system: 's1', side: home.id, effort: 3, day: 203}, {war: 'w1', system: 's1', side: home.id, effort: 3, day: 203});
rift.world.colonies[0].pop = 9; rift.world.markets['x|halo'] = {day: 204, n: 2}; rift.day = 204;
/* Flashpoint saved in between: a mercenary made (m1 in slot 0), a ground battle's event (with an id), day 202 */
const fp = clone(base); fp.mercs[0] = M.summary(m1); fp.mseq = 1; fp.mcur = 0; fp.rev = 1; fp.day = 202;
fp.world.warEvents.push({id: 'g1', war: 'w1', system: 's2', side: other.id, effort: 18, day: 202, ground: 'world b'});
fp.world.colonies[1].pop = 2;
const mg = Sv.mergeGalaxy(rift, fp, {pilot: 'p1'});
ok('8. Rifthelm saving after Flashpoint: Flashpoint\'s mercenary and its slot are kept', mg.mercs[0] && mg.mercs[0].id == 'm1' && mg.mseq == 1 && mg.mcur == 0, mg.mercs);
ok('9. … every war event of both: Rifthelm\'s two same-day kills (no ids) both, the ground battle\'s (by id) once, in day order', mg.world.warEvents.length == 4 && mg.world.warEvents.filter(e => e.day == 203).length == 2 && mg.world.warEvents.filter(e => e.id == 'g1').length == 1 && mg.world.warEvents.every((e, i, a) => !i || a[i - 1].day <= e.day), mg.world.warEvents);
ok('10. … the pilot\'s own colony from Rifthelm, another pilot\'s from the newer record; the later market; the later day', mg.world.colonies.find(c => c.id == 'c1').pop == 9 && mg.world.colonies.find(c => c.id == 'c2').pop == 2 && mg.world.markets['x|halo'].n == 2 && mg.day == 204 && mg.cur == 0 && mg.slots[0].id == 'p1');
const mg2 = Sv.mergeGalaxy(fp, Sv.unpackGalaxy(clone(mg)), {merc: 'm1'});
ok('11. and back again (Flashpoint saving after that): nothing lost either way', mg2.mercs[0].id == 'm1' && mg2.world.warEvents.length == 4 && mg2.world.colonies.find(c => c.id == 'c1').pop == 9 && mg2.slots[0].id == 'p1' && mg2.day == 204);
const twice = Sv.mergeGalaxy(mg, Sv.unpackGalaxy(clone(mg)), {pilot: 'p1'});
ok('12. merging a galaxy with itself changes nothing', JSON.stringify(twice.world.warEvents) == JSON.stringify(mg.world.warEvents) && twice.world.colonies.length == mg.world.colonies.length);
const Pp = {warEvents: rift.world.warEvents.slice(), markets: {}, mined: {}, colonies: [], others: [], explore: {sys: {}, pl: {}, sold: {}, names: {}}};
Object.defineProperty(Pp.explore, 'taken', {value: {pl: {}, land: {}, site: {}}, writable: true, enumerable: false});
Pp.warEvents.push({war: 'w1', system: 's1', side: home.id, effort: 3, day: 205});   /* (a kill after the merge was made) */
Sv.absorb(Pp, Sv.unpackGalaxy(clone(mg)), 'p1');
ok('13. what came in is taken into the pilot playing, without undoing what the pilot did since', Pp.warEvents.some(e => e.id == 'g1') && Pp.warEvents.some(e => e.day == 205) && Pp.warEvents.length == 5 && Pp.others.some(c => c.id == 'c2' && c.foreign), Pp.warEvents.length);

/* the store: the revision, and the merge when it moved */
(async () => {
	const disk = {}; const RG = {load: async k => k in disk ? clone(disk[k]) : null, save: async (v, k) => { if (v === null) delete disk[k]; else disk[k] = clone(v) }};
	const A = GS.make({RG, Sv, me: () => ({pilot: 'p1'})}), B = GS.make({RG, Sv, me: () => ({merc: 'm1'}), onMerged: gv => { B.got = gv }});
	await A.load(); await B.load();
	await A.save(Sv.packGalaxy(Sv.unpackGalaxy(clone(base)), null, null, 200));
	ok('14. a save gives the galaxy the next revision, in the head and in its own small record', disk['galaxy'].rev == 1 && disk['galaxy-rev'].rev == 1 && A.rev == 1, [disk['galaxy'].rev, disk['galaxy-rev']]);
	const fpg = Sv.unpackGalaxy(clone(fp)); fpg.rev = 0;
	await B.save(Sv.packGalaxy(fpg, null, null, 202));
	const after = Sv.unpackGalaxy(Sv.merge(disk['galaxy'], Array.from({length: 9}, (_, k) => disk['galaxy-' + (k + 1)])));
	ok('15. the other game, finding the revision moved since it loaded, reads the galaxy again and merges before saving', B.merges == 1 && B.got && after.rev == 2 && after.mercs[0].id == 'm1' && after.slots[0].id == 'p1', {m: B.merges, rev: after.rev});
	await A.save(Sv.packGalaxy(Sv.unpackGalaxy(clone(rift)), null, null, 204));
	const fin = Sv.unpackGalaxy(Sv.merge(disk['galaxy'], Array.from({length: 9}, (_, k) => disk['galaxy-' + (k + 1)])));
	ok('16. and the first game in turn: the mercenary stays, every event is there', A.merges == 1 && fin.rev == 3 && fin.mercs[0] && fin.mercs[0].id == 'm1' && fin.world.warEvents.length == 4, {m: A.merges, ev: fin.world.warEvents.length});
	await A.save(Sv.packGalaxy(fin, null, null, 204));
	ok('17. a game saving again with nobody else in between doesn\'t read the galaxy again', A.merges == 1 && disk['galaxy-rev'].rev == 4);
	const head = clone(disk['galaxy']); delete disk['galaxy-rev'];
	const C = GS.make({RG, Sv}); await C.load(); await C.save(Sv.packGalaxy(Sv.unpackGalaxy(Sv.merge(head, Array.from({length: 9}, (_, k) => disk['galaxy-' + (k + 1)]))), null, null, 204));
	ok('18. a galaxy without the small record (saved before 0.9.15) is read by its head\'s revision', C.merges == 0 && disk['galaxy-rev'].rev == 5);
	await C.reset();
	ok('19. wiping the galaxy clears its records and moves the revision on', !disk['galaxy'] && disk['galaxy-rev'].rev == 6);

	/* the mercenary */
	ok('20. a new mercenary: an id, their home power, standing and 20,000 SU\'s worth of its currency; Admiral as asked; a clean name', m1.id == 'm1' && m1.origin == home.id && m1.rep[home.id] > 0 && m1.wallet[home.currency.code] > 0 && m1.diff == 'admiral' && m1.name == 'Vale Orsk' && m1.day == 200);
	const mu = M.unpack(clone(M.pack(m1)));
	ok('21. saved and read back whole', JSON.stringify(mu) == JSON.stringify(m1));
	ok('22. a damaged record, a pilot\'s id or an unknown power is not a mercenary', M.unpack({}) === null && M.unpack(Object.assign(clone(m1), {id: 'p1'})) === null && M.unpack(Object.assign(clone(m1), {origin: 'nobody'})) === null && M.unpack(Object.assign(clone(m1), {mv: 2})) === null);
	ok('23. no Hardcore for mercenaries: the difficulty is Rookie, Pilot or Admiral, and nothing else is kept', M.make('m2', home.id, {diff: 'hardcore', hardcore: true}).diff == 'pilot' && !('hc' in M.make('m2', home.id, {hardcore: true})));
	const s = M.summary(m1);
	ok('24. its slot\'s summary is one the galaxy record accepts', Sv.unpackGalaxy(Object.assign(clone(g0), {mercs: [s, null, null, null, null, null]})).mercs[0].id == 'm1' && s.cash.code == home.currency.code && s.origName && s.power == 0);
	const g = {mseq: 4}; ok('25. ids are never handed out twice (m5 after m4, whatever slots are free)', M.nextId(g) == 'm5' && g.mseq == 5);
	ok('26. the days the galaxy moved on while a mercenary was away move their own day', M.shiftDays(clone(m1), 6).day == 206);

	/* the choice of games by address */
	const A0 = q => Ch.fromAddress(new URLSearchParams(q), 'rifthelm');
	ok('27. ?game= picks a game and remembers it; any other setting keeps the page\'s own game, not remembered; Rudolf OS\'s theme and flash don\'t count',
		JSON.stringify(A0('game=flashpoint')) == '{"game":"flashpoint","remember":true}' && JSON.stringify(A0('debug')) == '{"game":"rifthelm","remember":false}' && JSON.stringify(A0('duel')) == '{"game":"rifthelm","remember":false}' && A0('theme=dark&flash=reduce') === null && A0('') === null);
	/* the strings */
	const I = require(W + '/i18n.js'), FS = require(W + '/flashpoint/fp-strings.js'), src = require('fs').readFileSync(W + '/flashpoint/flashpoint.js', 'utf8');
	const all = Object.assign({}, Ch.STR, FS), langs = I.LANGS.slice(1).map(l => l[0]);
	const gaps = Object.entries(all).filter(([en, by]) => langs.some(l => !by[l])).map(([en]) => en);
	const asked = [...src.matchAll(/\btr\('((?:[^'\\]|\\.)+)'/g)].map(m => m[1].replace(/\\'/g, "'")).concat(Object.values(/DIFF_TEXT = \{([^}]*)\}/.exec(src)[1].match(/'[^']+'/g)).map(x => x.slice(1, -1)).filter(x => / /.test(x))).filter(x => /^[A-Z]/.test(x));
	const notKnown = [...new Set(asked)].filter(x => !all[x] && !I.EN.includes(x));
	ok('28. every string Flashpoint and the choice show has its eight translations (Rudolf OS\'s nine languages)', !gaps.length && !notKnown.length, {gaps, notKnown});
	I.add(FS); I.setLang('ja'); const ja = I.T('Mercenary {n}', {n: 3}); I.setLang('en');
	ok('29. added to the game\'s languages (i18n.js add), holes filled', ja == '傭兵 3' && I.T('Mercenary {n}', {n: 3}) == 'Mercenary 3', ja);
	console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
})();
