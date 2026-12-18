/* Rifthelm: the "orbital cover for the assault on <world>" war mission (docs/plan-flashpoint.md, Part 5, item 8; Rifthelm
   0.9.32, track R's fourth PR): assaults.js's offers (+12 effort, pay x1.8, due when the assault ends), encounters.js taking
   and counting it (the orbit held past the mark for a while, the enemy's ships in that assault hostile, paid and played
   into the war when held), and the mission kept by a save; old saves' missions load.
     node tests/rifthelm_cover_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const A = require(W + '/assaults.js'), En = require(W + '/encounters.js'), F = require(W + '/factions.js'), Tr = require(W + '/trade.js'), Sv = require(W + '/save.js'), E = require(W + '/economy.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const clone = x => JSON.parse(JSON.stringify(x));

/* an assault under way, and a day of it */
let a = null, day = 0;
for (let d = 200; d < 600 && !a; d++) { const x = A.active(d, [], []).find(q => q.state.open && A.endOf(q) - d >= 2); if (x) { a = x; day = d } }
ok('0. an assault under way to cover', !!a);
const side = a.attacker, foe = a.defender, list = A.active(day, [], []);

/* the offers */
const cov = A.coverOffers(side, day, list), mine = cov.find(m => m.assault == a.id);
ok('1. the attacker\'s stations offer orbital cover for it: +12 effort, the plan\'s text, against the other side, in its system', mine && mine.type == 'cover' && mine.effort == 12 && mine.text == 'Orbital cover for the assault on ' + a.world && mine.against == foe && mine.system == a.system && mine.war == a.war, mine);
ok('2. pay x1.8 of a war mission\'s base (800 to 1,200 SU), and the same offer all day', mine.reward >= 1440 && mine.reward <= 2160 && JSON.stringify(A.coverOffers(side, day + 0.7, list).find(m => m.assault == a.id)) == JSON.stringify(mine));
ok('3. the defender\'s too; a power in neither side, none', A.coverOffers(foe, day, list).some(m => m.assault == a.id && m.against == side) && !A.coverOffers(F.majors().find(p => p.id != side && p.id != foe).id, day, [a]).length);
ok('4. at most two a station, nearest first', (() => { const many = A.active(day, [], []), at = m => F.wars().find(w => w.id == m.war).systems.find(s => s.id == m.system).at, d = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
	let some = 0; for (const p of F.majors()) { const o = A.coverOffers(p.id, day, many, p.at); if (o.length > A.COVER.most) return false; if (o.length) some++;
		const ds = many.filter(q => q.attacker == p.id || q.defender == p.id).map(q => d(F.wars().find(w => w.id == q.war).systems.find(s => s.id == q.system).at, p.at)).sort((x, y) => x - y);
		if (o.some((m, i) => Math.abs(d(at(m), p.at) - ds[i]) > 1e-9)) return false } return some > 0 })());
ok('5. none for an assault that has ended or not begun', !A.coverOffers(side, A.endOf(a), A.all(A.endOf(a), [], []).filter(x => x.id == a.id)).length && !A.coverOffers(side, a.from - 1, A.all(a.from - 1, [], []).filter(x => x.id == a.id)).length);

/* at the bulletin board */
const port = {owner: side}, pl = Tr.newPlayer(side), offered = En.offers(pl, port, day, list), plain = En.offers(pl, port, day);
const o1 = offered.find(m => m.type == 'cover' && m.assault == a.id);
ok('6. the war office puts cover first, beside its other missions, priced in its own coin', o1 && offered[0].type == 'cover' && offered.length == plain.length + offered.filter(m => m.type == 'cover').length && o1.reward == Math.round(mine.reward * E.rate(mine.currency, day)));
ok('7. without the assaults (older callers), the board as before', !plain.some(m => m.type == 'cover'));
const acc = En.accept(pl, o1, day), m = acc.mission;
ok('8. taken: due the assault\'s last day (or in 10 days, if sooner), held for 0 s so far', acc.ok && m.due == Math.min(A.endOf(a) - 1, day + 10) && m.held === 0 && !En.complete(m), m && m.due);
ok('9. not offered again while you hold it', !En.offers(pl, port, day, list).some(x => x.type == 'cover' && x.assault == a.id) && !En.offers(pl, port, day + 1, A.active(day + 1, [], [])).some(x => x.type == 'cover' && x.assault == a.id));
ok('10. what is left, in words', /^Hold the orbit over .+ for the .+: 30% of it or more, 120 s more in the fight$/.test(En.need(m)), En.need(m));

/* the enemy's ships in that assault fight you; the same power's elsewhere don't, for this */
const theirs = {role: 'navy', faction: foe, ship: {value: 1}, asn: {id: a.id, side: 'def', ship: false}}, ours = {role: 'navy', faction: side, ship: {value: 1}, asn: {id: a.id, side: 'att', ship: false}}, elsewhere = {role: 'navy', faction: foe, ship: {value: 1}, asn: {id: 'zz', side: 'def', ship: false}};
const free = Tr.newPlayer(side); free.rep[foe] = 0;
pl.rep[foe] = 0;
ok('11. with cover in hand, the enemy\'s ships in that assault are hostile; your own side\'s and other assaults\' are not, by it', En.hostile(pl, theirs) && !En.hostile(pl, ours) && !En.hostile(pl, elsewhere) && !En.hostile(free, theirs));

/* counting it */
const towards = c => (side == a.attacker ? 1 : -1) * c;
En.cover(pl, a, towards(0.29), 60);
ok('12. below the mark, nothing counts', m.held === 0);
const got1 = En.cover(pl, a, towards(0.3), 70), got2 = En.cover(pl, a, towards(-0.5), 100), got3 = En.cover(pl, a, towards(0.8), 49);
ok('13. at or past it, the seconds count; lost for a while, they wait (not lost); 120 s held in all', m.held == 119 && !got1.length && !got2.length && !got3.length, m.held);
const got4 = En.cover(pl, a, towards(0.31), 5), again = En.cover(pl, a, towards(0.31), 5);
ok('14. held: told once, done', got4.length == 1 && got4[0] == m && m.held == 120 && !again.length && En.complete(m));
const wal = pl.wallet[mine.currency] || 0, evs = pl.warEvents.length, rs = En.settle(pl, day);
ok('15. paid and played into the war: +12 effort for its side in that system, the reward in the power\'s coin', rs.length == 1 && rs[0].ok && pl.wallet[mine.currency] > wal && pl.warEvents.length == evs + 1 && pl.warEvents[evs].effort == 12 && pl.warEvents[evs].side == side && pl.warEvents[evs].system == a.system && !pl.missions.length);

/* the other side's cover counts the other way */
const pd = Tr.newPlayer(foe), od = En.offers(pd, {owner: foe}, day, list).find(x => x.type == 'cover' && x.assault == a.id), md = En.accept(pd, od, day).mission;
En.cover(pd, a, towards(0.9), 30); const no = md.held; En.cover(pd, a, towards(-0.3), 30);
ok('16. the defender\'s cover counts the orbit its own way', no === 0 && md.held == 30);
ok('17. the assault won by the mission\'s side while you fly it: cover held; by the other, not', (() => { const p1 = clone(pd); const w1 = En.coverWon(p1, a, foe), p2 = clone(pd), w2 = En.coverWon(p2, a, side); return w1.length == 1 && En.complete(p1.missions[0]) && !w2.length && !En.complete(p2.missions[0]) })());
const late = clone(pd); const rl = En.settle(late, md.due + 1);
ok('18. not held by the time the assault ends: it fails', rl.length == 1 && !rl[0].ok && !late.missions.length);

/* the save */
{
	const back = Sv.unpackPlayer(clone(Sv.packPlayer(pd))), bm = back.missions[0];
	ok('19. a save keeps the mission: its assault, world, time held and due day', bm && bm.type == 'cover' && bm.assault == a.id && bm.world == a.world && bm.held == 30 && bm.due == md.due && En.need(bm) == En.need(md));
	const old = clone(Sv.packPlayer(Tr.newPlayer(side))); delete old.missions;
	const o2 = clone(Sv.packPlayer(pl)); o2.missions = [{id: 'x', type: 'strike', star: {id: 's', name: 'S', at: [0, 0, 0]}, due: 300, kills: 1, against: foe, issuer: side}];
	ok('20. older saves (no missions, or the older kinds only) load as before', Sv.unpackPlayer(old).missions.length == 0 && Sv.unpackPlayer(o2).missions[0].type == 'strike' && Sv.unpackPlayer(o2).missions[0].held === undefined);
	const sh = Sv.shiftDays(clone(back), 5);
	ok('21. its due day moves with the pilot\'s own time, as every mission\'s', sh.missions[0].due == md.due + 5);
}
console.log('\n' + P + ' passed, ' + Fa + ' failed');
process.exit(Fa ? 1 : 0);
