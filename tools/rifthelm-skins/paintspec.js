/* Rifthelm's paints (0.9.59; docs/plan-rifthelm-paint.md, Part 1): what each paint is, from the galaxy's own factions.
     node tools/rifthelm-skins/paintspec.js       (then python3 tools/rifthelm-skins/paints.py)
   Writes paints.json (every paint's design, kept in the repository so a change shows) and out/emblem-*.svg (the great
   powers' emblems, flags.js's own, for paints.py to draw).
   - Each great power: its service colours (its security forces': marshals, patrols, flagships), made from its flag's
     colours greyed a little toward a navy's, panelled (each kept as light or as dark as its flag, within what a hull can
     wear, so powers at war stay as far apart as flags.js keeps their flags), its emblem on its insignia; and its fleet colours (its other
     ships), its flag's field as their hull and its second colour as their stripe.
   - Each minor faction: a paint of its kind (nomads' patchwork in the colours of dust and rust; criminal groups'
     scarred charcoal with a sharp colour; prospectors' high-visibility paint; free ports' bold checks), shaded by its
     own name, and a mark of its own made from its kind.
   - Pirates: two paints. The yards: six neutral paints sold anywhere.
   Every colour is #rrggbb; "base" is which of the owner's four skins' plating a paint starts from. */
'use strict';
const fs = require('fs'), path = require('path');
const HERE = __dirname, WWW = path.join(HERE, '..', '..', 'apps', 'rudolf-rifthelm', 'www'), OUT = path.join(HERE, 'out');
const F = require(path.join(WWW, 'factions.js')), Fl = require(path.join(WWW, 'flags.js')), Me = require(path.join(WWW, 'meshes.js'));
F.relations();
const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k));
const lum = h => { const [r, g, b] = rgb(h); return (0.3 * r + 0.59 * g + 0.11 * b) / 255 };
/* a colour brought to a lightness a hull can wear (a near-black field lifted, a near-white one dimmed), its hue kept */
const toward = (h, L) => { const l = lum(h) || 0.01; if (l < L) return mix(h, '#ffffff', Math.min(1, (L - l) / (1 - l))); return mix(h, '#000000', Math.min(1, (l - L) / l)) };
const seedOf = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h };
const pick = (a, s) => a[s % a.length];
const short = n => n.replace(/^The /, '');
fs.mkdirSync(OUT, {recursive: true});
const paints = [];
/* the great powers */
const PAL = Fl.palettes(), NAVY = '#5b6470';
for (const m of F.majors()) {
	const p = PAL[m.id], fld = p.field, sec = p.second;
	fs.writeFileSync(path.join(OUT, 'emblem-' + m.id + '.svg'), Fl.emblem(m, 256));
	paints.push({id: 'service-' + m.id, name: short(m.name) + ' service colours', kind: 'service', faction: m.id, sold: 'never', share: 0, base: 'military',
		hull: toward(mix(fld, NAVY, 0.2), 0.24 + 0.45 * lum(fld)), dark: toward(mix(fld, '#20242a', 0.45), 0.1 + 0.18 * lum(fld)), trim: toward(sec, 0.4), accent: toward(mix(sec, '#ffffff', 0.25), 0.62),
		pattern: 'panels', engine: '#7fc4ff', insignia: 'emblem:' + m.id, seed: seedOf(m.id + 's')});
	paints.push({id: 'fleet-' + m.id, name: short(m.name) + ' fleet colours', kind: 'fleet', faction: m.id, sold: 'faction', share: 0.03, base: 'trade',
		hull: toward(fld, 0.36 + 0.5 * lum(fld)), dark: toward(mix(fld, '#1a1c20', 0.4), 0.12 + 0.2 * lum(fld)), trim: toward(sec, 0.35), accent: toward(mix(sec, '#ffffff', 0.4), 0.75),
		pattern: 'stripe', engine: '#8fd0ff', insignia: 'emblem:' + m.id, seed: seedOf(m.id + 'f')});
}
/* the minor factions, by kind */
const KIND = {
	nomad: {base: 'own', pattern: 'patchwork', share: 0.025, hulls: ['#b49a72', '#a8835a', '#9c8f78', '#b08a64'], trims: ['#7a3e22', '#5e4a2c', '#8a5a2a'], engine: '#ffb060'},
	criminal: {base: 'trade', pattern: 'scarred', share: 0.04, hulls: ['#3a3c40', '#4a2e30', '#2e3a36', '#3a3048'], trims: ['#c22a3a', '#8a2ac2', '#7fd42a', '#e0a020'], engine: '#ff5a5a'},
	prospector: {base: 'trade', pattern: 'hazard', share: 0.025, hulls: ['#e08a2a', '#d8c02a', '#c4602a'], trims: ['#2a2c30', '#2a3a5a'], engine: '#ffd27a'},
	freeport: {base: 'civic', pattern: 'checks', share: 0.025, hulls: ['#d8dcd6', '#c8d8e4', '#e4d8c4', '#d4e4d0'], trims: ['#1e6a78', '#22508a', '#2a7a5a', '#7a2a5a'], engine: '#7fe0d8'}};
const nth = {};   /* each faction of a kind its own hull and trim from the kind's (the first of a kind the first of each) */
for (const f of F.minors()) {
	const K = KIND[f.type], s = seedOf(f.id), k = nth[f.type] = (nth[f.type] == null ? 0 : nth[f.type] + 1), hull = K.hulls[k % K.hulls.length], trim = K.trims[(k + (k >= K.trims.length ? 1 : 0)) % K.trims.length];
	paints.push({id: 'minor-' + f.id, name: short(f.name) + ' colours', kind: 'minor', faction: f.id, type: f.type, sold: 'faction', share: K.share, base: K.base,
		hull, dark: toward(mix(hull, '#18191c', 0.6), 0.16), trim, accent: toward(mix(trim, '#ffffff', 0.35), 0.7), pattern: K.pattern, engine: K.engine, insignia: 'mark:' + f.type, seed: s});
}
/* pirates */
paints.push({id: 'pirate-0', name: 'Pirate black', kind: 'pirate', faction: null, sold: 'never', share: 0, base: 'trade', hull: '#2c2a2a', dark: '#141313', trim: '#a8241e', accent: '#d8cfc0', pattern: 'scarred', engine: '#ff6a3a', insignia: 'mark:pirate', seed: 11});
paints.push({id: 'pirate-1', name: 'Pirate rust', kind: 'pirate', faction: null, sold: 'never', share: 0, base: 'trade', hull: '#7a4a30', dark: '#2a1c16', trim: '#d8c05a', accent: '#e8e0d0', pattern: 'camo', engine: '#ff8a3a', insignia: 'mark:pirate', seed: 23});
/* the yards' neutral paints */
const YARD = [
	['yard-white', 'Yard white', 'own', '#e4e6e8', '#7a8088', '#3a5a8a', '#c8d4e4', 'panels'],
	['yard-gunmetal', 'Gunmetal', 'military', '#5e646c', '#25282c', '#9aa4b0', '#c8d0d8', 'panels'],
	['yard-survey', 'Survey orange', 'own', '#e2742a', '#3a3c40', '#f2f2ee', '#ffffff', 'stripe'],
	['yard-racing', 'Racing two-tone', 'trade', '#2a4a9a', '#141a2a', '#f2f2ee', '#e8c02a', 'stripe'],
	['yard-hazard', 'Hazard yellow', 'trade', '#e2c02a', '#2a2a2c', '#1c1c1e', '#f2e8a0', 'hazard'],
	['yard-matte', 'Matte black', 'military', '#2a2c30', '#121315', '#3a3e44', '#5a606a', 'panels']];
for (const [id, name, base, hull, dark, trim, accent, pattern] of YARD) paints.push({id, name, kind: 'yard', faction: null, sold: 'any', share: 0.02, base, hull, dark, trim, accent, pattern, engine: '#7fc4ff', insignia: 'none', seed: seedOf(id)});
/* where the owner's engine art lies in a skin's ship square (the old wedge's engine, meshes.js): [x, y, w, h] in its 512 px */
const W = Me.ship(10, 'high'), C = Me.COL.engine, uv = []; for (let i = 0; i < W.p.length / 9; i++) if (W.c[i * 12 + 3] >= 0.99 && Math.abs(W.c[i * 12] - C[0]) < 1e-6) { for (let j = 0; j < 6; j += 2) uv.push([W.t[i * 6 + j], W.t[i * 6 + j + 1]]); if (uv.length >= 6) break }
const xs = uv.map(q => q[0] * 2048), ys = uv.map(q => (1 - q[1]) * 2048), engineBox = [Math.round(Math.min(...xs)), Math.round(Math.min(...ys)), Math.round(Math.max(...xs) - Math.min(...xs)), Math.round(Math.max(...ys) - Math.min(...ys))];
fs.writeFileSync(path.join(HERE, 'paints.json'), JSON.stringify({_: 'Made by paintspec.js from the galaxy\'s factions and flags (0.9.59): do not edit by hand; paints.py draws them', engineBox, paints}, null, 1) + '\n');
console.log(paints.length, 'paints; the engine art at', engineBox.join(','));
