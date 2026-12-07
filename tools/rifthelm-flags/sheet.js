/* Draws every great power's flag and emblem on one sheet, with the facts each comes from (flags.js).
     node tools/rifthelm-flags/sheet.js OUT.svg     (then, for a picture: rsvg-convert OUT.svg -o OUT.png) */
const path = require('path'), fs = require('fs'), W = path.join(__dirname, '../../apps/rudolf-rifthelm/www');
const F = require(path.join(W, 'factions.js')), Fl = require(path.join(W, 'flags.js'));
const M = F.majors(), cols = 3, cw = 560, ch = 250, pad = 24, rows = Math.ceil(M.length / cols);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const inner = s => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cw + pad}" height="${rows * ch + pad + 46}" viewBox="0 0 ${cols * cw + pad} ${rows * ch + pad + 46}" font-family="DejaVu Sans, sans-serif"><rect width="100%" height="100%" fill="#14171d"/><text x="${pad}" y="34" fill="#e8e6df" font-size="20" font-weight="bold">Rifthelm: the great powers' flags and emblems</text>`;
M.forEach((m, i) => {
	const x = pad + (i % cols) * cw, y = 56 + Math.floor(i / cols) * ch, S = Fl.spec(m), w = S.why;
	o += `<g transform="translate(${x} ${y})"><svg x="0" y="0" width="240" height="160" viewBox="0 0 300 200">${inner(Fl.flag(m))}</svg><svg x="252" y="0" width="72" height="72" viewBox="0 0 100 100">${inner(Fl.emblem(m))}</svg>`;
	o += `<text x="0" y="182" fill="#e8e6df" font-size="15" font-weight="bold">${esc(m.name)}</text><text x="0" y="200" fill="#9aa3b2" font-size="11">${esc(m.species.name)} of ${esc(m.home.name)}</text>`;
	const lines = ['Sun: ' + w.sun, 'Shape: ' + S.device + ', ' + w.device, w.marks,].concat(w.stars ? ['Marks joined: ' + w.stars] : []).concat([ 'Field: ' + w.field, 'Second colour: ' + w.second, 'Layout: ' + w.layout + (S.gov == 'Directorate' ? (S.arms ? ' (arms before trade)' : ' (trade before arms)') : '')]);
	lines.forEach((t, k) => { o += `<text x="252" y="${88 + k * 15}" fill="#c9cfda" font-size="10.5">${esc(t)}</text>` });
	o += '</g>';
});
fs.writeFileSync(process.argv[2] || 'flags.svg', o + '</svg>');
