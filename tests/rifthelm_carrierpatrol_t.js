/* Rifthelm: the security patrols about a pilot's fleet carrier, without a browser (patrols.js; docs/plan-rifthelm-carriers.md
   Part 5, item 1).
     node tests/rifthelm_carrierpatrol_t.js */
const D0 = '../apps/rudolf-rifthelm/www/', Pt = require(D0 + 'patrols.js'), T = require(D0 + 'travel.js'), G = require(D0 + 'galaxy.js'), F = require(D0 + 'factions.js'), C = require(D0 + 'combat.js'), Fl = require(D0 + 'flight.js'), S = require(D0 + 'ships.js'), O = require(D0 + 'outfit.js'), K = require(D0 + 'carriers.js'), En = require(D0 + 'encounters.js'), Tr = require(D0 + 'trade.js'), ML = require(D0 + 'masslock.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' - ' + String(JSON.stringify(x)).slice(0, 900))) };
const day = 40, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), portOf = st => T.portFor(st, day);
const cap = F.majors()[0], near = G.starsNear(cap.star.x, cap.star.y, cap.star.z, 12).filter(s => s.id != cap.star.id && !s.heart);
const held = near.filter(s => { const o = T.ownerOf(s, day); return o.owner && !o.contested }), withPort = held.find(portOf), noPort = held.find(s => !portOf(s));
let wild = null, front = null;
for (const d of [12, 20, 30, 45, 60]) for (const m of F.majors()) for (const v of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) { if (wild && front) break; for (const s of G.starsNear(m.star.x + v[0] * d, m.star.y + v[1] * d, m.star.z, 2.5)) { const o = T.ownerOf(s, day); if (!wild && !o.owner && !o.contested && !s.heart) wild = s; if (!front && o.contested) front = s } }
const who = st => Pt.holder(st, day, portOf(st));
ok('1. in a power\'s space its own security has the watch, with a port in the system or without; in its capital\'s too', who(withPort) == T.ownerOf(withPort, day).owner && who(noPort) == T.ownerOf(noPort, day).owner && Pt.holder(cap.star, day, {owner: cap.id}) == cap.id);
const minor = F.minors()[0].id;
ok('2. none in space no power holds, on a front, at the Maw, in the Rift, nor for a port of a small faction or of nobody\'s', wild && who(wild) == null && front && Pt.holder(front, day, {owner: cap.id}) == null && Pt.holder({id: 'H', heart: true}, day, null) == null && Pt.holder({id: 'R:1', rift: true}, day, {owner: cap.id}) == null && Pt.holder(wild, day, {owner: minor}) == null && Pt.holder(wild, day, {owner: null}) == null && Pt.muster(wild, day, null, 1).length == 0, [wild && wild.name, front && front.name]);
ok('3. a colony sponsored by a power in space nobody claims is patrolled as its port is', Pt.holder(wild, day, {owner: cap.id}) == cap.id && Pt.muster(wild, day, {owner: cap.id}, 1).length >= 1);
const many = (st, port) => Array.from({length: 60}, (_, v) => Pt.muster(st, day, port, v)), A = many(withPort, portOf(withPort)), B = many(noPort, null), D = many(cap.star, {owner: cap.id});
const ns = L => [...new Set(L.map(x => x.length))].sort().join();
ok('4. as many as at the port: one or two, two or three in the capital\'s system; one where the power has no port', ns(A) == '1,2' && ns(D) == '2,3' && ns(B) == '1', [ns(A), ns(D), ns(B)]);
ok('5. each the power\'s own navy\'s hull, up to Medium, up to Large at the capital, and a patrol to every rule of the encounters\'', A.concat(B).flat().every(n => n.role == 'patrol' && n.ship.who.includes('navy') && ['XS', 'S', 'M'].includes(n.ship.size)) && D.flat().every(n => n.faction == cap.id && ['XS', 'S', 'M', 'L'].includes(n.ship.size)) && D.flat().some(n => n.ship.size == 'L'));
ok('6. the same on the same day and visit, another on the next', JSON.stringify(Pt.muster(withPort, day + 0.4, portOf(withPort), 3)) == JSON.stringify(Pt.muster(withPort, day, portOf(withPort), 3)) && new Set(A.map(x => JSON.stringify(x))).size > 20);
const P = Tr.newPlayer(cap.id), n0 = D[0][0];
ok('7. they leave an honest pilot alone, and take a wanted one; pirates are their enemies', !En.hostile(P, n0) && En.enemies(n0, {role: 'pirate', faction: minor}, P) && (P.bounties[cap.currency.code] = 500, En.hostile(P, n0)));
/* flown: twenty minutes about a carrier, by the game's own pilot (combat.js think) */
const cs = {pos: [1e5, -2e5, 3e4], at: {right: [0, 0, 1], up: [1, 0, 0], fwd: [0, 1, 0]}}, frame = {pos: cs.pos, right: cs.at.right, up: cs.at.up, fwd: cs.at.fwd};
const fly = (hull, secs, start, ring) => { const w = {a: 0.3, way: 1, ring}, p0 = start || Pt.point(w, cs), s = Fl.create(hull, {p: p0, q: [0, 0, 0, 1], v: [0, 0, 0]}); s.radius = hull.length / 2; const n = {s, cs: C.state(O.derive(hull)), ai: {mode: 'patrol', base: 'patrol', fleeAt: 0.15}}, seen = new Set(); let lo = 1e9, hi = 0, hit = 0, lock = 0, back = null;
	if (start) w.off = true;
	for (let i = 0; i < secs * 30; i++) { const home = Pt.next(w, cs, s.p, false), c = C.think(n, null, home, i / 30, () => 0.5, 1, false, null); Fl.step(s, {pitch: c.pitch, yaw: c.yaw, roll: c.roll, throttle: c.throttle, strafe: [0, 0], thrust: 0}, 1 / 30, null); const d = len(s.p, cs.pos); if (back == null && d < ring * 1.2) back = i / 30; if (back != null) { lo = Math.min(lo, d); hi = Math.max(hi, d) } if (K.hit('carrier', frame, s.p, s.radius)) hit++; lock = Math.max(lock, ML.level(cs.pos, [{p: s.p, size: hull.size, radius: s.radius, name: 'x'}], [], 'S').level); seen.add(((Math.round(w.a / (Math.PI / 3)) % 6) + 6) % 6) }
	return {lo, hi, hit, lock, back, seen: seen.size} };
const hM = S.ships().find(h => h.who.includes('navy') && h.size == 'M'), hL = S.ships().find(h => h.who.includes('navy') && h.size == 'L'), fM = fly(hM, 1200, null, Pt.BEAT.ring), fL = fly(hL, 1200, null, Pt.BEAT.ringBig);
ok('8. flown for twenty minutes, a Medium and a Large one go all the way round it, never nearer than 2 km, never far off, and never through it', [fM, fL].every(f => f.seen == 6 && f.lo > 2000 && f.hi < 9000 && f.hit == 0), [fM, fL]);
ok('9. three of them hold up no jump drive at the carrier: their mass lock there is under 1 in all', fM.lock * 3 < 1 && fL.lock * 3 < 1, [fM.lock, fL.lock]);
const far = fly(hM, 300, [1e5 + 3000, -2e5 - 14000, 3e4 + 9000], Pt.BEAT.ring);
ok('10. from a chase 16 km off it comes back to its round by the nearest point, not through the carrier', far.back != null && far.back < 200 && far.hit == 0 && far.lo > 1500, far);
ok('11. the deck\'s screen says whose they are, or that there are none', Pt.report(cap.star, day, {owner: cap.id}).name == cap.name && Pt.report(wild, day, null) == null);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
