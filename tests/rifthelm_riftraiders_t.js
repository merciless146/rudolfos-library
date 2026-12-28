/* Rifthelm: the raiders of colonies in the Rift are the Riftborn (docs/plan-rifthelm-ultra-worlds.md, Part 9, "The raiders
   in the Rift as built"): who the raiders are, how many, how strong, on whom they fire, what a raid of theirs pays and
   leaves, and that no port's raid days have moved.
     node tests/rifthelm_riftraiders_t.js */
const path = require('path'), crypto = require('crypto');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const En = req('encounters.js'), Rd = req('raids.js'), F = req('factions.js'), S = req('ships.js'), Ca = req('canisters.js'), Co = req('colonies.js'), Tr = req('trade.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const seeded = a => () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, a | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 };

const r = seeded(5), rift = [], here = [];
for (let i = 0; i < 300; i++) { rift.push(...En.raiders(3, true, () => ({raid: 'k' + i}), r)); here.push(...En.raiders(3, false, () => ({raid: 'k' + i}), r)) }
const small = l => l.every(n => ['XS', 'S', 'M'].includes(n.ship.size) && n.ship.hard.some(Boolean));
ok('1. in the Rift every raider is a Riftborn ship, small to medium and armed, belonging to its raid', rift.length == 900 && rift.every(n => n.role == 'riftborn' && n.faction == 'riftborn' && n.ship.rift && /^k/.test(n.raid) && n.wing == 'raid' && n.ai == 'attack') && small(rift));
const h = rift[0].ship, base = S.hull(h.id);
ok('2. as strong as any Riftborn ship met in the Rift: three times the hull and shields of the hull it copies', h.hull == base.hull * 3 && h.shield == base.shield * 3 && h.dmgK == En.RIFTBORN.dmgK && new Set(rift.map(n => n.ship.id)).size > 8);
const gangs = new Set(F.minors().filter(m => m.type == 'criminal').map(m => m.id));
ok('3. everywhere else they are the pirates of one criminal gang, as they were', here.every(n => n.role == 'pirate' && gangs.has(n.faction) && !n.ship.rift && S.hull(n.ship.id).who.includes('pirate')) && small(here) && here.every((n, i) => n.faction == here[i - i % 3].faction));
const own = Tr.newPlayer(F.majors()[0].id); own.rep.riftborn = 1000;
const tr = {role: 'trader', faction: F.majors()[0].id, ship: base}, tw = Object.assign({}, rift[1]);
ok('4. they fire on the pilot whoever they are, and on the port\'s traffic; never on one another', En.hostile(own, rift[0]) && En.enemies(rift[0], tr, own) && En.enemies(tr, rift[0], own) && !En.enemies(rift[0], tw, own));
const w0 = JSON.stringify(own.wallet), res = En.killed(own, Object.assign({id: 'n1', cs: {}}, rift[0]), {star: {id: 'R:x', x: 0, y: 0, z: 0, rift: true}, day: 10, own: {}});
ok('5. no bounty on one and no crime in destroying it', JSON.stringify(own.wallet) == w0 && res.pay.length == 0 && !res.msg.some(m => /Crime|Bounty/.test(m)), res);
const drop = new Set(); for (let i = 0; i < 200; i++) Ca.wreck('riftborn', h, r).forEach(g => drop.add(g));
ok('6. what they carry is the Rift\'s own', [...drop].every(g => ['Nullite', 'Voidglass', 'Aetherium', 'Precursor Relics'].includes(g)) && drop.has('Nullite'), [...drop]);
const port = (cls, more) => Object.assign({id: 'orbital', cls, colony: true, world: 'x'}, more);
ok('7. as many as a raid on a port of that size on the ground: two at an outpost in space, three at a station or an asteroid port, four at a great port; the surface ports\' as they were', ['trefoil', 'lantern', 'geode', 'halo'].map(c => Rd.size(port(c))).join() == '2,3,3,4'
	&& ['camp', 'outpost', 'settlement', 'base', 'field', 'starport'].map(kind => Rd.size({kind, surface: true, cls: 'halo'})).join() == '2,2,3,3,3,4' && Rd.size({surface: true, cls: 'halo'}) == 2 && Object.values(Co.PORTS).filter(p => !p.surface).every(p => Rd.RAID.space[p.cls]));
/* the days: the roll of 200 ports on 60 days, compared with main before (raids.js at 115532b) */
{
	const H = crypto.createHash('sha256'); let n = 0;
	for (let i = 0; i < 200; i++) for (let d = 0; d < 60; d++) { const q = i % 2 ? {id: 'surface:W' + i + ':colony', colony: true, kind: 'settlement'} : {id: 'surface:W' + i + ':0', kind: ['camp', 'outpost', 'base', 'starport'][i / 2 % 4], owner: i % 3 ? 'x' : null};
		const u = Rd.under('s' + i, q, d, {security: (i % 10) / 10}); if (u) n++; H.update(u ? '1' : '0') }
	const got = n + ' ' + H.digest('hex').slice(0, 24); ok('8. no port\'s raid days have moved (12,000 rolls, compared with main before), so Rifthelm and Flashpoint still agree', got == '1553 7d37fb9845344fbf26f23bdb', got);
}
/* haulers */
ok('9. the haulers bound for a colony in the Rift are raided by the Riftborn, elsewhere by pirates', (() => { const said = id => { for (let k = 0; k < 400; k++) { const pl = Tr.newPlayer(F.majors()[0].id); pl.colonies = [{id, star: {id, name: 'Ulu', at: [900, 900, 0]}, stage: 'building', port: 'outpost', need: {Iron: 10}, got: {}, coming: {Iron: 10}, builds: [], due: 9999, independent: true}]; pl.hauls = [{colony: id, job: 'port', good: 'Iron', tons: 10 + k, eta: 5}]; const o = Co.turn(pl, 6), l = (Array.isArray(o) ? o : o && o.out || []).find(x => /raided the haulers/.test(x.text)); if (l) return l.text } return '' }; return /^The Riftborn raided/.test(said('R:1,1,1/#0')) && /^Pirates raided/.test(said('1,1,1/#0')) })());
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
