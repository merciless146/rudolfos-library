/* Rifthelm's rival salvagers and relic hunters (L4.7, docs/plan-rifthelm-sites.md: rivals.js), in node: how often a crew is at a
   wreck and whose, how it takes to the pilot by standing, what is left after ten days, the hunters at ruins, what they work off.
     node tests/rifthelm_rivals_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = f => require(path.join(DIR, f));
const V = req('rivals.js'), W = req('wrecksites.js'), S = req('ships.js'), F = req('factions.js'), G = req('galaxy.js'), R = req('reputation.js'), Sv = req('save.js'), Tr = req('trade.js'), En = req('encounters.js'), T = req('travel.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const M = F.majors(), gang = F.minors().find(m => m.type == 'criminal'), nomad = F.minors().find(m => m.type == 'nomad'), newP = () => Tr.newPlayer(M[0].id);
const mk = o => Object.assign({id: 'wreck:T:7', kind: 'wreck', world: 'T', seed: 77, ship: 'wren', size: S.hull('wren').size, length: S.hull('wren').length, day: 210, season: 7, dir: [0, 0, 1], radius: 900, faction: M[1].id, pod: true, recorder: true}, o);
const many = (n, day, ctx) => Array.from({length: n}, (_, i) => V.crew(mk({id: 'wreck:T' + i + ':7', seed: i * 31}), day, ctx)), share = (L, f) => L.filter(f).length / L.length;
try {
	const held = {space: 'claimed', holder: M[0].id}, none = {space: 'unclaimed', holder: null}, front = {space: 'contested', holder: M[0].id};
	const a = share(many(4000, 211, held), Boolean), b = share(many(4000, 215, held), Boolean);
	ok('1. a crew is there one day in five at first, three in five from the third day', Math.abs(a - 0.2) < 0.03 && Math.abs(b - 0.6) < 0.03, {a, b});
	ok('2. none before it fell, none after ten days, none at an old hulk, a ship that fell, one\'s own wreck, or in the Rift', !many(300, 209, held).some(Boolean) && !many(300, 220, held).some(Boolean) && ['hulk'].every(kind => !Array.from({length: 200}, (_, i) => V.crew(mk({kind, seed: i, id: 'h' + i}), 215, held)).some(Boolean)) && [{fallen: true}, {own: {}}, {rift: true}].every(o => !Array.from({length: 200}, (_, i) => V.crew(mk(Object.assign({seed: i, id: 'q' + i}, o)), 215, held)).some(Boolean)));
	ok('3. the same crew all day, and another draw the next', JSON.stringify(many(50, 215.1, held)) == JSON.stringify(many(50, 215.9, held)) && JSON.stringify(many(50, 215, held)) != JSON.stringify(many(50, 216, held)));
	const L = many(6000, 215, held).filter(Boolean), U = many(6000, 215, none).filter(Boolean), C = many(6000, 215, front).filter(Boolean), k = (l, q) => share(l, c => c.k == q);
	ok('4. licensed crews where a power holds, for that power; nomads and gangs where none does; all three on a front', Math.abs(k(L, 'licensed') - 0.7) < 0.03 && L.every(c => c.k != 'licensed' || c.f == M[0].id) && !k(U, 'licensed') && Math.abs(k(U, 'nomad') - 0.5) < 0.03 && ['licensed', 'nomad', 'gang'].every(q => k(C, q) > 0.25), [k(L, 'licensed'), k(U, 'nomad')]);
	ok('5. each flies what its kind flies, one ship or two, armed', L.concat(U).every(c => c.ships.length >= 1 && c.ships.length <= 2 && c.ships.every(id => { const h = S.hull(id); return h && h.hard.some(Boolean) && h.who.includes(c.k == 'gang' ? 'pirate' : 'salvager') }) && F.byId(c.f)) && L.concat(U).filter(c => c.k == 'gang').every(c => F.byId(c.f).type == 'criminal'));
	ok('6. half are there before the pilot, half come after, 20 to 90 s on', Math.abs(share(L, c => !c.late) - 0.5) < 0.04 && L.every(c => !c.late || (c.late >= 20 && c.late <= 90)));

	/* the manner */
	const man = (f, k, rep, more) => { const p = newP(); p.rep[f] = rep; Object.assign(p, more); return V.manner(p, {k, f}) };
	ok('7. by standing with their power: hostile, wary, neutral, friendly', [-700, -300, 0, 50, 200, 800].map(v => man(M[1].id, 'licensed', v)).join() == 'hostile,wary,neutral,neutral,friendly,friendly' && [-700, -300, 0, 200].map(v => man(nomad.id, 'nomad', v)).join() == 'hostile,wary,neutral,friendly');
	ok('8. a gang\'s attack anyone under Neutral with them, a new pilot too, and leave its friends be', [-700, -200, 0, 200].map(v => man(gang.id, 'gang', v)).join() == 'hostile,hostile,neutral,friendly' && F.minors().filter(m => m.type == 'criminal' && m.sponsor != M[0].id).every(m => V.manner(newP(), {k: 'gang', f: m.id}) == 'hostile'));
	const foe = M.find(m => F.relation(M[0].id, m.id) < 0);
	ok('9. a bounty in their coin, or a commission with their enemy, makes them hostile whatever the standing', man(M[1].id, 'licensed', 300, {bounties: {[M[1].currency.code]: 100}}) == 'hostile' && man(M[1].id, 'licensed', 300, {bounties: {[M[1].currency.code]: 0}}) == 'friendly' && (!foe || man(foe.id, 'licensed', 50, {commission: M[0].id}) == 'hostile'));
	ok('10. who minds a pilot who helps himself: the wary always, the friendly never, one neutral crew in eight', V.minds('wary', {}) && !V.minds('friendly', {touchy: true}) && V.minds('neutral', {touchy: true}) && !V.minds('neutral', {touchy: false}) && Math.abs(share(L.concat(U, C), c => c.touchy) - 0.125) < 0.02);
	ok('11. a crew that means no harm is not hostile to the game, nor a gang\'s; one fired on is, with its mates', (() => { const p = newP(); p.rep[gang.id] = 0; const n = {role: 'salvager', faction: gang.id}, m = {role: 'salvager', faction: gang.id}, before = En.hostile(p, n); En.provoke(n, [n, m]); return !before && En.hostile(p, n) && En.hostile(p, m) })());

	/* ten days on */
	const x = mk({ship: S.ships().find(h => h.who.includes('explorer') && h.cargo > 10).id}), p = newP(); W.find(p, 's', x, 215); W.mark(p, 's', x, 8);
	ok('12. ten days down, others have stripped it: only its recorder is left, and the save keeps that', !V.picked(x, 219.9) && V.picked(x, 220) && !V.picked(mk({fallen: true}), 230) && V.strip(p, 's', x) && !V.strip(p, 's', x) && (() => { const r = W.recOf(Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(p)))), 's', x); return r.b == (W.STRIP | W.CORE | 8) && !W.holdLeft(x, r).length && !W.has(r, W.REC) && !W.spent(x, r) && !V.worth(x, r) })(), W.recOf(p, 's', x));
	ok('13. a wreck the pilot has not found has no record to change, and is worth a crew\'s while', !V.strip(newP(), 's', x) && V.worth(x, null));
	ok('14. on the ground they take a canister every 30 s and have the hull in three minutes', V.work(29).cans == 0 && V.work(95).cans == 3 && !V.work(179).strip && V.work(180).strip);

	/* relic hunters */
	const far = {x: 0, y: G.REGIONS[3][1] * 1.2, z: 0}, glow = {x: G.REGIONS[1][2] * 0.5, y: 0, z: 0}, hs = (star, ctx, rec, o) => Array.from({length: 3000}, (_, i) => V.hunters(Object.assign({id: 'ruin:' + i, kind: 'field', seed: i}, o), 100, i, star, ctx, rec));
	ok('15. relic hunters: 15 visits in a hundred, in the Glow or where nobody holds; none in a power\'s space farther out', Math.abs(share(hs(far, none), Boolean) - 0.15) < 0.025 && Math.abs(share(hs(glow, held), Boolean) - 0.15) < 0.025 && !hs(far, held).some(Boolean), [G.regionAt(glow.x, 0, 0).name, share(hs(glow, held), Boolean)]);
	ok('16. a gang\'s, there first; none at a ruin begun, a Precursor site, the story\'s vault, or in the Rift', hs(far, none).filter(Boolean).every(c => c.k == 'gang' && !c.late && c.hunt) && !hs(far, none, {b: 1}).some(Boolean) && !hs(far, none, null, {kind: 'precursor'}).some(Boolean) && !hs(far, none, null, {story: 0}).some(Boolean) && !hs(Object.assign({rift: true}, far), none).some(Boolean) && hs(far, none, {b: 0}).some(Boolean));
	ok('17. they have a name and something to say', V.name({k: 'licensed', f: M[0].id}, S.hull('scavenger')) == 'Greyhook Teratorn' && !/^The /.test(V.name({k: 'nomad', f: nomad.id}, S.hull('tinker'))) && Object.keys(V.LINES).every(q => V.LINES[q].includes(V.line(q))));
} catch (e) { ok('threw', false, String(e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
