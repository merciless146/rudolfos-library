/* Rifthelm: what a commanded big ship has no use for (outfit.js bigRefit, BIGNOT; docs/plan-rifthelm-big-ships.md, Parts 6
   and 7): gimballed guns, the tractor and the Autopilot Computer, what is paid back for them, and what outfitting offers.
     node tests/rifthelm_bigrefit_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www'), O = require(W + '/outfit.js'), S = require(W + '/ships.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' - ' + JSON.stringify(x).slice(0, 700) : '')) } };
const hull = id => S.ships().find(h => h.id == id), big = hull('warden'), small = hull('kestrel');
const tr = Object.keys(O.CAT).find(k => k == 'tractor'), cat = id => O.CAT[id].cat;
{ const fit = O.stock(big), L = O.layout(big); const put = (m) => { const c = cat(m.id), i = fit[c].findIndex((x, j) => (c != 'internal' || L.internal[j] >= (m.size || 1)) && (c != 'external' || L.external[j] >= (m.size || 1)) && !(x && ['autopilot', 'tractor', 'heavyG', 'pulseG'].includes(x.id))); fit[c][i] = m; return i };
	fit.internal = fit.internal.map(m => m && m.id == 'autopilot' ? null : m); put({id: 'autopilot', size: 1, grade: 'C'}); put({id: 'tractor', size: O.CAT.tractor.sizes[0], grade: O.CAT.tractor.grades[0]}); put({id: 'heavyG', size: 3, grade: 'C'}); put({id: 'pulseG', size: 1, grade: 'C'});
	const before = JSON.stringify(fit), r = O.bigRefit(big, fit), ids = f => ['internal', 'external', 'utility'].flatMap(c => f[c] || []).filter(Boolean).map(m => m.id);
	const want = O.price({id: 'autopilot', size: 1, grade: 'C'}) + O.price({id: 'tractor', size: O.CAT.tractor.sizes[0], grade: O.CAT.tractor.grades[0]}) + (O.price({id: 'heavyG', size: 3, grade: 'C'}) - O.price({id: 'heavy', size: 3, grade: 'C'})) + (O.price({id: 'pulseG', size: 1, grade: 'C'}) - O.price({id: 'pulse', size: 1, grade: 'C'}));
	ok('1. the fit given is not changed; a new one comes back', JSON.stringify(fit) == before && r.fit !== fit);
	ok('2. the tractor and the Autopilot Computer come out, and the gimballed guns become their plain kind', !ids(r.fit).some(i => ['autopilot', 'tractor', 'heavyG', 'pulseG'].includes(i)) && ids(r.fit).includes('heavy') && ids(r.fit).includes('pulse') && ids(r.fit).length == ids(fit).length - 2, ids(r.fit));
	ok('3. paid back: the two modules at their full price, and for each gun the price between gimballed and plain', r.refund == want && want > 0 && r.what.length == 4 && r.what.every(w => w.refund >= 0 && w.name), [r.refund, want, r.what]);
	const again = O.bigRefit(big, r.fit); ok('4. done twice, it pays once', again.refund == 0 && again.what.length == 0 && JSON.stringify(again.fit) == JSON.stringify(r.fit));
	ok('5. the fit that comes back is one the hull can carry', O.valid(big, r.fit));
	const up = O.stock(big); const gi = up.external.findIndex((m, j) => O.layout(big).external[j] >= 3); up.external[gi] = {id: 'heavyG', size: 3, grade: 'C', sv: 0.5}; const r2 = O.bigRefit(big, up);
	ok('6. a salvaged gun keeps its wear, and its lesser price between is what is paid', r2.fit.external[gi].id == 'heavy' && r2.fit.external[gi].sv == 0.5 && r2.refund == O.price(up.external[gi]) - O.price(r2.fit.external[gi]) && r2.refund > 0, r2) }
{ const fit = O.stock(small); fit.internal[0] = {id: 'autopilot', size: 1, grade: 'C'}; const r = O.bigRefit(small, fit);
	ok('7. a small hull keeps its Autopilot Computer, tractor and gimbals, and is paid nothing', r.refund == 0 && JSON.stringify(r.fit) == JSON.stringify(fit)) }
{ const port = {pop: 9e9, tech: 9, name: 'T', id: 'p'}, slots = h => { const L = O.layout(h); return [...L.internal.map((z, i) => ({cat: 'internal', i})), ...L.external.map((z, i) => ({cat: 'external', i})), ...Array.from({length: L.utility}, (_, i) => ({cat: 'utility', i}))] }, sold = h => new Set(slots(h).flatMap(sl => O.offers(h, sl, port, 's')).map(m => m.id));
	O.BIGSW.on = false; const off = sold(big), sm0 = sold(small); O.BIGSW.on = true; const on = sold(big), sm = sold(small);
	const not = id => O.BIGNOT.includes(id) || /gimballed/.test(O.CAT[id].name), gone = [...off].filter(not);
	ok('8. before big ships are commanded, outfitting offers a big hull what it does today: gimballed guns among it, no drone bay', gone.length >= 2 && gone.some(i => /G$/.test(i)) && !off.has('collector'), gone);
	ok('9. once they are: no Autopilot Computer, no tractor and no gimballed gun for a big hull; everything else as before, and the drone bay and the strike suite', gone.every(i => !on.has(i)) && [...off].filter(i => !not(i)).every(i => on.has(i)) && on.has('collector') && on.has('oss') && on.size == off.size - gone.length + 2, [gone, on.size, off.size]);
	ok('10. a small hull is offered just what it was, and no drone bay', [...sm0].sort().join() == [...sm].sort().join() && !sm.has('collector') && sm.size > 5) }
{ const st = O.stock(big), ids = ['internal', 'external', 'utility'].flatMap(c => st[c]).filter(Boolean).map(m => m.id); O.BIGSW.on = false; const old = O.stock(big); O.BIGSW.on = true;
	ok('11. big ships are commanded by default, and a big hull\'s own fit then has no gimballed gun, tractor or Autopilot Computer (its old one is still there for a check that asks)', O.bigRefit(big, st).what.length == 0 && O.valid(big, st) && !ids.some(i => O.BIGNOT.includes(i)) && O.valid(big, old), ids) }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
