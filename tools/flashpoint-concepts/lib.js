/* Shared drawing helpers for Flashpoint's concept sheets (concepts.js). Everything is plain SVG text, in the faceted,
   flat-shaded look of Rifthelm's own models. Concepts only: nothing here is in a game. GPL-2.0-or-later. */
const path = require('path'), W = path.join(__dirname, '../../apps/rudolf-rifthelm/www');
const F = require(path.join(W, 'factions.js')), Fl = require(path.join(W, 'flags.js'));
const {PALE, DARK, contrast} = Fl;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const inner = s => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const rgb = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => rgb(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
const dk = (c, t) => mix(c, '#000000', t), lt = (c, t) => mix(c, '#ffffff', t);
const f1 = v => Math.round(v * 10) / 10;
const pts = a => a.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ');
const poly = (a, fill, extra) => `<polygon points="${pts(a)}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
const LINE = '#0c0e12', INK = 'stroke="#0c0e12" stroke-width="1.2" stroke-linejoin="round"';
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
let UID = 0; const uid = p => p + (++UID);
/* a planet type's two colours, from the game's own table (meshes.js) */
const BIOME = {Barren: ['#6b635c', '#9e9485'], Exotic: ['#9e6b2e', '#e0bd6b'], Desert: ['#a8804d', '#dbb880'], Tundra: ['#9eadbd', '#ebf0f7'], Ocean: ['#143369', '#336b9e'],
	Terra: ['#1f427a', '#4d753d'], Forest: ['#1a3d70', '#296129'], EarthLike: ['#1a4280', '#578042']};
/* text, wrapped to a width in characters */
function wrap(t, n) { const lines = ['']; for (const w of String(t).split(' ')) { if ((lines[lines.length - 1] + ' ' + w).length > n && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] += (lines[lines.length - 1] ? ' ' : '') + w } return lines }
function text(x, y, t, o) { o = o || {}; return `<text x="${f1(x)}" y="${f1(y)}" fill="${o.fill || '#c9cfda'}" font-size="${o.size || 11.5}"${o.bold ? ' font-weight="bold"' : ''}${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.italic ? ' font-style="italic"' : ''}>${esc(t)}</text>` }
function para(x, y, t, n, o) { o = o || {}; const lh = o.lh || (o.size || 11.5) * 1.32; return wrap(t, n).map((l, i) => text(x, y + i * lh, l, o)).join('') }
/* a power's facts and colours, by name */
const M = F.majors(), power = name => { const m = M.find(m => m.name.includes(name)); if (!m) throw new Error('no power ' + name); const S = Fl.spec(m); return {m, S, A: S.field, B: S.second, sun: S.sun, name: m.name, short: m.name.replace(/^The /, '')} };
const visorOf = S => S.why.second.startsWith('infrared') ? '#b3202f' : S.why.second.startsWith('ultraviolet') ? '#8d6cf5' : '#9fd0ea';
const emblem = (P, x, y, s) => P.emblemSvg ? `<svg x="${f1(x - s / 2)}" y="${f1(y - s / 2)}" width="${f1(s)}" height="${f1(s)}" viewBox="0 0 100 100">${P.emblemSvg}</svg>` : `<svg x="${f1(x - s / 2)}" y="${f1(y - s / 2)}" width="${f1(s)}" height="${f1(s)}" viewBox="0 0 100 100">${inner(Fl.emblem(P.m, s < 40 ? 24 : 110))}</svg>`;
const flag = (P, x, y, w) => `<svg x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(w * 2 / 3)}" viewBox="0 0 300 200">${inner(Fl.flag(P.m))}</svg>`;
const sheet = (w, h, title, sub, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="DejaVu Sans, sans-serif"><rect width="100%" height="100%" fill="#14171d"/>` + text(24, 38, title, {fill: '#e8e6df', size: 21, bold: true}) + text(24, 58, sub, {fill: '#9aa3b2', size: 12}) + body + '</svg>';
const card = (x, y, w, h, body) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="6" fill="#1b1f27"/>${body}</g>`;
module.exports = {F, Fl, PALE, DARK, contrast, esc, inner, hex, rgb, mix, dk, lt, f1, pts, poly, LINE, INK, rng, uid, BIOME, wrap, text, para, M, power, visorOf, emblem, flag, sheet, card};
