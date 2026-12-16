/* ===== Rifthelm: Flashpoint: a suit's modules, their health and what breaks (docs/plan-flashpoint.md Part 3, item 2;
   0.7.0) =====
   Shields, then armour, then the suit's modules, as a ship's damage goes (modules.js, combat.js): what gets through to
   the armour also lands on one of the suit's modules, picked by how much of the suit it is (a shot to the head lands on
   the helmet's: the visor or the seal), and an explosion is spread over several. A module at nothing stops working until
   it's repaired:
   - power cell: every powered module goes dark (all of the below but the seal);
   - servos: half the speed, and no sprint;
   - jump jets: jumps half as high;
   - battery: the shield doesn't come back, and a cloak won't run;
   - visor: no marks over friends and enemies, and a wider aimed spread;
   - seal: where the air can't be breathed, the rebreather's reserve (60 s in Standard gear) runs down, then the armour's
     wearer does; mended, the reserve fills again;
   - the utility items carried (motion scanner, repair tool, nanohive, nanite injector, cloak): each stops.
   The drop beacon and the internal modules aren't hit: the beacon has done its work once the clone is down, and the
   internal ones are part of the armour and the shield themselves.
   Repairs: a repair tool (an ally's, or one's own, on oneself when no ally beside needs it), a medical kit once the
   armour is whole, the nanite injector's revive (what is broken comes back to a quarter), and a new clone's suit is whole.
   A better tier's module takes more to break (tough, from fp-gear.js derive). Where the battle lands a hit comes from a
   draw of its own (S.Rm), so the rest of a battle's draws stay as they were. All are starting numbers.
   Pure, for node and the page. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
/* id, name (fp-gear.js's, for its strings), hp: its health in Standard gear; size: its share of the hits; has: the suits that carry it;
   at: where it sits on the HUD's figure (x from -1 to 1, its right the viewer's left; y from 0 at the soles to 1) */
const MODULES = [
	{id: 'cell', name: 'Power cell', hp: 50, size: 0.12, critical: true, at: [0, 0.66]},
	{id: 'servos', name: 'Servos', hp: 36, size: 0.24, at: [-0.32, 0.27]},
	{id: 'jets', name: 'Jump jets', hp: 30, size: 0.12, at: [0.3, 0.74]},
	{id: 'battery', name: 'Battery', hp: 34, size: 0.14, at: [0, 0.52]},
	{id: 'visor', name: 'Visor', hp: 26, size: 0.1, at: [0, 0.94]},
	{id: 'seal', name: 'Seal and rebreather', hp: 30, size: 0.1, critical: true, at: [0, 0.82]},
	{id: 'scanner', name: 'Motion scanner', hp: 26, size: 0.06, has: s => s.scan > 0, at: [-0.45, 0.8]},
	{id: 'repair', name: 'Repair tool', hp: 26, size: 0.06, has: s => s.repair > 0, at: [0.62, 0.5]},
	{id: 'nanohive', name: 'Nanohive', hp: 26, size: 0.06, has: s => s.hive > 0, at: [0.3, 0.56]},
	{id: 'injector', name: 'Nanite injector', hp: 26, size: 0.06, has: s => s.inj > 0, at: [-0.62, 0.5]},
	{id: 'cloak', name: 'Cloak', hp: 26, size: 0.06, has: s => s.cloak > 0, at: [-0.3, 0.56]}];
const BY = Object.fromEntries(MODULES.map(m => [m.id, m]));
/* what a broken one does, in a line (the HUD's) */
const EFFECT = {cell: 'everything powered is down', servos: 'slowed, no sprint', jets: 'half jumps', battery: 'no shield back', visor: 'no marks, wider aim', seal: 'on reserve air',
	scanner: 'down', repair: 'down', nanohive: 'down', injector: 'down', cloak: 'down'};
const K = {slow: 0.5, jump: 0.71, aim: 1.6, botAim: 0.75, revive: 0.25, chunk: 12, refill: 10, choke: 6};   /* (a jump's speed ×0.71: half the height) */
/* a suit's modules whole: {id: {hp, max}} */
function fit(suit) { const t = suit.tough || {}, out = {}; for (const m of MODULES) if (!m.has || m.has(suit)) { const max = Math.round(m.hp * (t[m.id] || 1)); out[m.id] = {hp: max, max} } return out }
/* whether a soldier's module works: not broken, and (but for the seal) the power cell not either */
const works = (u, id) => { const d = u.mods; if (!d) return true; if (d[id] && d[id].hp <= 0) return false; return id == 'seal' || id == 'cell' || !d.cell || d.cell.hp > 0 };
const broken = u => MODULES.filter(m => u.mods && u.mods[m.id] && u.mods[m.id].hp <= 0).map(m => m.id);
const damaged = u => !!u.mods && Object.values(u.mods).some(m => m.hp < m.max);
/* a hit of `amount` (what reached the armour); rnd: the draw; head: to the head; spread: an explosion, shared out in chunks.
   Returns the ids it broke */
function hit(u, amount, rnd, head, spread) {
	const out = []; if (!u.mods || !(amount > 0)) return out;
	for (let left = amount; left > 1e-9;) { const a = spread ? Math.min(left, K.chunk) : left; left -= a;
		const list = head ? [BY.visor, BY.seal] : MODULES.filter(m => u.mods[m.id]); let x = rnd() * list.reduce((s, m) => s + m.size, 0);
		const m = list.find(q => (x -= q.size) < 0) || list[list.length - 1], d = u.mods[m.id], was = d.hp; d.hp = Math.max(0, was - a); if (was > 0 && d.hp <= 0) out.push(m.id) }
	return out }
/* mended by `n` points, the most worn first (of two alike, the power cell); returns the ids that work again */
function mend(u, n) {
	const out = [], frac = m => u.mods[m.id].hp / u.mods[m.id].max;
	while (n > 1e-9) { const worst = MODULES.filter(m => u.mods[m.id] && frac(m) < 1).sort((a, b) => frac(a) - frac(b))[0]; if (!worst) break;
		const d = u.mods[worst.id], a = Math.min(n, d.max - d.hp); if (d.hp <= 0) out.push(worst.id); d.hp = d.max - d.hp - a < 1e-6 ? d.max : d.hp + a; n -= a }
	return out }
/* revived: what is broken comes back to a quarter */
function patch(u) { const out = broken(u); for (const id of out) u.mods[id].hp = u.mods[id].max * K.revive; return out }
const RiftFpDamage = {MODULES, BY, EFFECT, K, fit, works, broken, damaged, hit, mend, patch};
if (typeof module != 'undefined') module.exports = RiftFpDamage; else root.RiftFpDamage = RiftFpDamage;
})(typeof window != 'undefined' ? window : globalThis);
