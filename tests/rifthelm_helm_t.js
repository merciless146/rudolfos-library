/* Rifthelm: the helm (helm.js; docs/plan-rifthelm-big-ships.md, Part 3): every big hull flown by orders through flight assist.
   "Tested without a page for every big hull: it arrives, it holds its distance within a tenth, it does not overshoot into what
   it approaches, it stops."
     node tests/rifthelm_helm_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const Hm = require(W + '/helm.js'), Fl = require(W + '/flight.js'), S = require(W + '/ships.js'), Sc = require(W + '/scene.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' - ' + JSON.stringify(x).slice(0, 700) : '')) } };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(dot(a, a)), norm = a => mul(a, 1 / (len(a) || 1));
const DT = 1 / 20, every = [...S.ships(), ...S.precursors()], big = every.filter(h => Hm.flies(h)), small = every.filter(h => !Hm.flies(h));
const ship = (hull, o) => { const s = Fl.create(hull, o); s.radius = hull.length / 2; return s };
/* flies an order for secs, the target moving as it does; gives what happened */
function run(hull, order, tgt, speed, secs, o) {
	const s = ship(hull, o), T = tgt ? {p: tgt.p.slice(), v: (tgt.v || [0, 0, 0]).slice(), r: tgt.r || 0, f: tgt.f} : null, log = {least: 1e99, doneAt: null, heldFrom: null, last: null, ranges: [], vmaxSeen: 0, swept: 0};
	let prev = null;
	for (let t = 0; t < secs; t += DT) {
		const r = Hm.step(s, order, T, speed); Fl.step(s, r.input, DT, null); if (T) T.p = add(T.p, mul(T.v, DT));
		if (T) { const d = len(sub(T.p, s.p)) - T.r - s.radius; log.least = Math.min(log.least, d); if (t > secs - 60) log.ranges.push(d); const u = norm(sub(s.p, T.p)); if (prev && t > secs - 120) log.swept += Math.acos(Math.max(-1, Math.min(1, dot(u, prev)))); prev = u }
		if (r.done && log.doneAt == null) log.doneAt = t; if (r.held) { if (log.heldFrom == null) log.heldFrom = t } else log.heldFrom = null;
		log.vmaxSeen = Math.max(log.vmaxSeen, len(s.v)); log.last = r;
	}
	log.s = s; log.T = T; return log;
}
const all = (name, f) => { const bad = []; for (const h of big) { const r = f(h); if (r !== true) bad.push([h.name, r]) } ok(name + ' (' + big.length + ' hulls)', !bad.length, bad.slice(0, 3)) };
const q = (f, up) => Sc.lookRotation(norm(f), up || [0, 0, 1]);

ok('1. the helm flies L, XL and Capital hulls and no smaller: sixteen of them today', big.length == 16 && big.every(h => ['L', 'XL', 'Capital'].includes(h.size)) && small.length > 20 && small.every(h => ['XS', 'S', 'M'].includes(h.size)), big.map(h => h.name));

all('2. fly this way: the nose comes onto the direction and the ship holds the speed bar\'s speed', h => { const dir = norm([0.6, -0.5, 0.62]), sp = h.speed * 0.6, r = run(h, {k: 'way', dir}, null, sp, 150, {q: q([0, 1, 0])}), off = Math.acos(Math.min(1, dot(Fl.forward(r.s), dir))), v = len(r.s.v);
	return off < 0.04 && Math.abs(v - sp) < sp * 0.08 && dot(norm(r.s.v), dir) > 0.995 && r.vmaxSeen <= h.speed * 1.02 || {off, v, sp} });

all('3. approach: it arrives within 500 m of the thing\'s hull, is done, and never runs into it', h => { const tgt = {p: [3000, 20000, -4000], r: 300}, r = run(h, {k: 'approach'}, tgt, h.speed, 420, {q: q([1, 0, 0])}), end = r.ranges[r.ranges.length - 1];
	return r.doneAt != null && Math.abs(end - 500) <= 50 && r.least > 380 && len(r.s.v) < 1.5 || {done: r.doneAt, end, least: r.least, v: len(r.s.v)} });

all('4. and a thing that is moving: it comes up to it and stays with it', h => { const v = [h.speed * 0.25, 0, h.speed * 0.1], tgt = {p: [0, 9000, 0], v, r: 150}, r = run(h, {k: 'approach'}, tgt, h.speed, 420, {q: q([0, 0, 1], [0, 1, 0])}), end = r.ranges[r.ranges.length - 1], rel = len(sub(r.s.v, v));
	return Math.abs(end - 500) <= 50 && rel < 1.5 && r.least > 380 && r.last.held || {end, rel, least: r.least} });

all('5. keep at range: from too near it backs off, from too far it closes, and holds the distance within a tenth', h => { const out = []; for (const from of [1500, 14000]) { const tgt = {p: [0, from + h.length / 2 + 200, 0], r: 200}, r = run(h, {k: 'range', r: 5000}, tgt, h.speed, 420, {q: q([0, 1, 0])}), lo = Math.min(...r.ranges), hi = Math.max(...r.ranges); if (!(lo > 4500 && hi < 5500 && r.last.held && r.doneAt == null)) out.push({from, lo, hi}) } return !out.length || out });

all('6. orbit: it settles on the circle, holds its distance within a tenth, goes round, and no faster than the speed bar', h => { const sp = h.speed * 0.5, tgt = {p: [0, 12000, 0], r: 250}, r = run(h, {k: 'orbit', r: 5000}, tgt, sp, 700, {q: q([0, 1, 0])}), lo = Math.min(...r.ranges), hi = Math.max(...r.ranges), v = len(r.s.v);
	return lo > 4500 && hi < 5500 && r.swept > 0.25 && v <= sp * 1.05 && v > 3 && r.last.held || {lo, hi, swept: r.swept, v, sp} });

all('7. orbit a thing that is moving: the circle goes with it', h => { const sp = h.speed * 0.5, tv = [h.speed * 0.15, 0, 0], tgt = {p: [0, 9000, 0], v: tv, r: 250}, r = run(h, {k: 'orbit', r: 5000}, tgt, sp, 700, {q: q([0, 1, 0])}), lo = Math.min(...r.ranges), hi = Math.max(...r.ranges);
	return lo > 4400 && hi < 5600 && r.swept > 0.15 || {lo, hi, swept: r.swept} });

all('8. stop: from its top speed it comes to rest, and says so', h => { const r = run(h, {k: 'stop'}, null, h.speed, 200, {v: [0, 0, h.speed], q: [1, 0, 0, 0]});
	return r.doneAt != null && len(r.s.v) < 1 && r.doneAt < 150 || {done: r.doneAt, v: len(r.s.v)} });

all('9. align: it turns onto the thing, is done when its nose is within two degrees, and holds the speed', h => { const tgt = {p: [-4e7, 2e7, 5e7], r: 6e6}, sp = h.speed * 0.75, r = run(h, {k: 'align'}, tgt, sp, 200, {q: q([0, 1, 0])}), off = Math.acos(Math.min(1, dot(Fl.forward(r.s), norm(sub(tgt.p, r.s.p)))));
	return r.doneAt != null && off < Hm.HELM.aligned && Math.abs(len(r.s.v) - sp) < sp * 0.08 || {done: r.doneAt, off, v: len(r.s.v), sp} });

all('10. follow: it takes its place off the leader and flies as the leader flies', h => { const tv = [0, h.speed * 0.5, 0], off = [600, -900, 100], tgt = {p: [0, 6000, 0], v: tv, r: 100, f: [0, 1, 0]}, r = run(h, {k: 'follow', off}, tgt, h.speed, 500, {q: q([1, 0, 0])}), d = len(sub(r.s.p, add(r.T.p, off))), rel = len(sub(r.s.v, tv)), nose = dot(Fl.forward(r.s), [0, 1, 0]);
	return d < Math.max(60, h.length * 0.3) && rel < 3 && nose > 0.99 && r.last.held || {d, rel, nose} });

{ const h = big[0], s = ship(h), a = Hm.step(s, null, null, 50), b = Hm.step(s, {k: 'orbit', r: 1000}, null, 50), c = Hm.step(s, {k: 'nonsense'}, {p: [0, 100, 0]}, 50);
	ok('11. no order, an order with nothing to be about, or one it does not know: the ship is brought to rest', [a, b, c].every(r => r && r.input && r.input.pitch === 0 && r.done === true));
	const far = Hm.closing(s, 1e6, 80), near = Hm.closing(s, 20, 80), at = Hm.closing(s, 0, 80);
	ok('12. the speed it comes up to a point at falls to rest there, and is never more than asked', far == 80 && near < 20 && near > 0 && at <= 0.5, [far, near, at]);
	ok('13. an order in words, for the line beside the speed bar', Hm.say({k: 'orbit', r: 5000}, 'Warden', v => v / 1000 + ' km').join('|') == 'Orbiting|Warden|5 km' && Hm.say({k: 'approach'}, 'Halo')[0] == 'Approaching' && Hm.say(null)[0] == 'Stopped' && Hm.say({k: 'way'}).length == 1);
	ok('14. the distances offered', Hm.HELM.reach == 500 && Hm.HELM.orbits.join() == '1000,2500,5000,10000') }
/* ---------- targets (Part 5) ---------- */
{ const L = S.ships().find(h => h.size == 'L'), XL = S.ships().find(h => h.size == 'XL'), Cp = S.ships().find(h => h.size == 'Capital'), M = S.ships().find(h => h.size == 'M');
	ok('15. a Large ship locks four targets, an XL six, a Capital eight; a small ship none this way', Hm.lockMost(L) == 4 && Hm.lockMost(XL) == 6 && Hm.lockMost(Cp) == 8 && Hm.lockMost(M) == 0);
	const t = Hm.lockTime;
	ok('16. a lock takes two seconds on a ship its own size at 5 km; longer on a smaller one and a more distant one; never under one second or over fifteen', Math.abs(t(160, 160, 5000) - 2) < 1e-9 && t(160, 20, 5000) > 5 && t(160, 20, 5000) < 6 && t(160, 160, 15000) == 6 && t(160, 160, 100) == 1 && t(2200, 8, 30000) == 15 && t(160, 1600, 5000) == 1);
	const K = Hm.locks(); const r = [Hm.lockAsk(K, 'a', 0, 2, 3, 1000), Hm.lockAsk(K, 'a', 0, 2, 3, 1000), Hm.lockAsk(K, 'b', 1, 2, 2, 1000), Hm.lockAsk(K, 'c', 1, 2, 2, 1000), Hm.lockAsk(K, 'd', 1, 9, 2, 40000)];
	ok('17. asking: a lock begins; not twice on one, not past the most, not past its reach', r.join() == 'locking,has,locking,full,far' && K.list.length == 2 && K.active == null);
	const far = {a: 1000, b: 1000}, gone = new Set(), step = at => Hm.lockStep(K, at, id => gone.has(id), id => far[id]);
	const e1 = step(2.9), e2 = step(3.05), sh = Hm.lockShare(Hm.lockOf(K, 'a'), 1.5);
	ok('18. each completes after its own time; the first to complete is the active target', !e1.length && e2.map(e => e.id + e.what).sort().join() == 'alocked,blocked' && K.active != null && K.list.every(l => l.done) && Hm.lockShare(Hm.lockOf(K, 'a'), 99) == 1);
	const a0 = K.active, n1 = Hm.lockNext(K), n2 = Hm.lockNext(K);
	ok('19. the next-target key goes round the locked ones; a click makes one active', n1 != a0 && n2 == a0 && Hm.lockActive(K, 'b') && K.active == 'b' && !Hm.lockActive(K, 'zz'));
	far.b = 31000; const e3 = step(4);
	ok('20. one that goes out of reach is lost, and the active target passes to another locked one', e3.length == 1 && e3[0].id == 'b' && e3[0].what == 'lost' && K.active == 'a' && K.list.length == 1);
	gone.add('a'); const e4 = step(5); ok('21. one that is no more is lost; with none left there is no active target', e4[0].what == 'lost' && K.active == null && !K.list.length && Hm.lockNext(K) == null && !Hm.lockDrop(K, 'a')) }
/* ---------- slots (Part 5) ---------- */
{ const KINDS = {pulse: {name: 'Pulse laser'}, gatling: {name: 'Gatling'}, mining: {name: 'Mining laser'}, missile: {name: 'Missile', homing: 1}, torpedo: {name: 'Torpedo', homing: 1}}, guns = [{kind: 'pulse'}, {kind: 'gatling'}, {kind: 'pulse'}, {kind: 'mining'}, {kind: 'torpedo'}];
	const c = Hm.slots(guns, KINDS, {missiles: 4, flares: 6}), a = Hm.slots(guns, KINDS, {missiles: 4, flares: 6, analysis: true, scan: true});
	ok('22. in Combat mode: each kind of weapon one group with its count, then the missiles and the flares with what is left; the mining lasers last and safe; things that home are not a group', c.map(x => x.id).join() == 'g:pulse,g:gatling,missile,flare,g:mining' && c[0].n == 2 && c[0].held && !c[0].safe && c[2].n == 4 && !c[2].held && c[4].safe, c);
	ok('23. in Analysis mode: the mining lasers first and live, then the scans; the other weapons there and safe; no missiles', a.map(x => x.id).join() == 'g:mining,scan,pulse,g:pulse,g:gatling' && !a[0].safe && a[3].safe && a[4].safe, a);
	const many = Hm.slots(Array.from({length: 14}, (_, i) => ({kind: 'k' + i})), Object.fromEntries(Array.from({length: 14}, (_, i) => ['k' + i, {name: 'K' + i}])), {missiles: 1, flares: 1});
	ok('24. never more than ten; no guns, no missiles, no flares: none', many.length == 10 && Hm.slots([], KINDS, {}).length == 0) }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
