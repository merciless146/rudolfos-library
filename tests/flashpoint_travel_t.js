/* Rifthelm: Flashpoint 0.23.0's travel, in node (the owner, 2026-12-20): who hires at a port (fp-market.js hosts): its
   holder in full; its allies and its nearest powers a few each (none against the holder, none the mercenary is Hostile
   with); at a free port only the nearest powers; and travel's words in all nine languages, each used.
     node tests/flashpoint_travel_t.js */
const fs = require('fs'), path = require('path');
const W = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Mk = require(W + '/flashpoint/fp-market.js'), F = require(W + '/factions.js'), STR = require(W + '/flashpoint/fp-strings.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 600) : '')) } };
try {
	F.relations(); const day = 120, merc = rep => ({origin: 'major0', rep: rep || {}});
	const all = []; for (const o of F.majors()) all.push([Mk.capital(o.id), Mk.hosts(Mk.capital(o.id), merc(), day)]);
	ok('1. at a power\'s capital its holder hires first, in full', all.every(([p, H]) => H[0] && H[0].id == p.id && H[0].role == 'owner' && H[0].n == null));
	ok('2. the others offer a few each (2), allies first, then the powers nearest it', all.every(([p, H]) => H.slice(1).every(h => h.n == Mk.OTHER && (h.role == 'ally' || h.role == 'near'))) && all.every(([p, H]) => { const r = H.slice(1).map(h => h.role); return r.indexOf('near') < 0 || r.lastIndexOf('ally') < r.indexOf('near') }));
	ok('3. none of them its enemy; its allies are its allies', all.every(([p, H]) => H.slice(1).every(h => F.relation(h.id, p.id) >= 0 && (h.role != 'ally' || F.relation(h.id, p.id) > 0))));
	const near = all.flatMap(([p, H]) => H.filter(h => h.role == 'near').map(h => { const a = F.byId(h.id).at, b = Mk.placeOf(p, day); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) }));
	const frees = F.minors().filter(o => o.type == 'freeport').map(o => [{k: 'free', id: o.id}, Mk.hosts({k: 'free', id: o.id}, merc(), day)]);
	ok('4. a free port: no holder; the two powers nearest it (within ' + Mk.NEAR + ' pc)', frees.every(([p, H]) => H.length >= 1 && H.length <= 2 && H.every(h => h.role == 'near' && h.n == Mk.OTHER)) && frees.flatMap(([p, H]) => H.map(h => { const a = F.byId(h.id).at, b = Mk.placeOf(p, day); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) })).concat(near).every(d => d <= Mk.NEAR), frees.map(([p, H]) => [p.id, H.map(h => h.id)]));
	const ally = all[0][1].find(h => h.role == 'ally'), cut = Mk.hosts(Mk.capital('major0'), merc({[ally.id]: -800}), day), self = Mk.hosts(Mk.capital('major0'), merc({major0: -800}), day);
	ok('5. a power the mercenary is Hostile with hires them nowhere (nor lets them in)', !cut.some(h => h.id == ally.id) && !self.some(h => h.id == 'major0') && !Mk.places(Object.assign(merc({major3: -800}), {port: Mk.capital('major0')})).some(p => p.id == 'major3'));
	const war = F.wars().find(w => w.a == 'major0' || w.b == 'major0'), foe = war.a == 'major0' ? war.b : war.a, sys = war.systems[0], fp = {k: 'front', id: 'major0', name: sys.name};
	ok('6. a port behind a front: its power hires there in full, and the port lies at the front\'s system', Mk.hosts(fp, merc(), day)[0].id == 'major0' && JSON.stringify(Mk.placeOf(fp, day)) == JSON.stringify(sys.at) && Mk.hosts(fp, merc(), day).every(h => h.id != foe));
	ok('7. no more than ' + Mk.OTHER_ALL + ' from the others in all (the board, flashpoint.js offers) and ' + Mk.OTHER + ' from each', Mk.OTHER == 2 && Mk.OTHER_ALL == 4 && /others\.slice\(0, Mk\.OTHER_ALL\)/.test(fs.readFileSync(W + '/flashpoint/flashpoint.js', 'utf8')) && /got\.slice\(0, h\.n\)/.test(fs.readFileSync(W + '/flashpoint/flashpoint.js', 'utf8')));
	const words = ['Travel', '{p} hires here', 'No power holds it', 'a few contracts from {l}', 'Going to another port takes two hours. Its holder offers its contracts there, and its allies and the powers near it a few of theirs; its market is there too.', 'You are at {p}', 'Offered here as an ally of {h}', 'Offered here: {p} is near this port', 'At {p}: its holder\'s contracts, and a few from its allies and the powers near it.', 'At {p}, which no power holds: a few contracts from the powers near it.'];
	const src = fs.readFileSync(W + '/flashpoint/flashpoint.js', 'utf8') + fs.readFileSync(W + '/flashpoint/fp-shop.js', 'utf8');
	ok('8. travel\'s words in all nine languages, and used', words.every(k => STR[k] && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => STR[k][l]) && src.includes(k.replace(/'/g, '\\\''))), words.filter(k => !STR[k] || !src.includes(k.replace(/'/g, '\\\''))));
} catch (e) { ok('the test ran', false, String(e.stack || e)) }
console.log(`\n${P} passed, ${N} failed`); process.exit(N ? 1 : 0);
