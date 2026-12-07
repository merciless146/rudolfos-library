/* ===== Rifthelm: city lights (0.9.2; the owner, 2026-12-07).
   The night side of a settled world shows its cities: sparse where a system holds few people, plentiful where it
   holds billions.
   - Which worlds: in a system with people (travel.js: its ports' population, and a player's colony), every world
     people could live on in the open: a living world, one with traces of life, or another habitable one (in the zone,
     or a good ESI; the same three kinds the population formula counts), never a gas giant. A colony's own world
     counts as settled whatever its kind.
   - How many: by the system's head count on a logarithmic scale (nothing under about 3,000 people, everything at 3
     billion), times the world's kind (a living world all of it, traces of life 0.8, another habitable one 0.6).
   - Where: on land only (meshes.js marks each vertex land or not: seas and ice caps stay dark; an ocean world, with
     no land, has its cities on its ice caps), gathered into
     regions, and only on the night side (render.js draws them: the mesh's shader up close, a faint glow on the
     far-off sprite). The Canvas fallback draws none. */
(function (root) {
'use strict';
const LIGHTS = {lo: 3.5, hi: 9.5, kinds: {alive: 1, life: 0.8, habitable: 0.6}, colony: 0.6};
/* a world's kind, as travel.js's population formula sorts them (null: barren or a gas giant) */
const kindOf = p => !p || p.gas ? null : p.alive ? 'alive' : p.life ? 'life' : p.inHZ || (p.esi || 0) > 0.6 ? 'habitable' : null;
/* 0 to 1 from a head count */
const level = pop => Math.max(0, Math.min(1, (Math.log10(Math.max(1, pop || 0)) - LIGHTS.lo) / (LIGHTS.hi - LIGHTS.lo)));
/* how thick a world's lights are (0: none). p: the galaxy model's planet; pop: the system's people; colonyWorld: the
   name of the world a colony stands on, if any */
function density(p, pop, colonyWorld) {
	if (!p || p.gas) return 0;
	const k = kindOf(p), w = Math.max(k ? LIGHTS.kinds[k] : 0, colonyWorld != null && p.name == colonyWorld ? LIGHTS.colony : 0);
	return Math.round(level(pop) * w * 1000) / 1000;
}
const RiftLights = {LIGHTS, kindOf, level, density};
if (typeof module != 'undefined') module.exports = RiftLights; else root.RiftLights = RiftLights;
})(this);
